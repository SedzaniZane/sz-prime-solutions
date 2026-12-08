-- Privileged session; run after migrations. No fixture or permission change is committed.
begin;
select set_config('request.jwt.claims', jsonb_build_object(
  'role','authenticated','sub',(select user_id from public.staff_profiles where active limit 1),
  'aal','aal2')::text, true);
set local role authenticated;
select set_config('test.request_id', public.create_customer_service_request(
  p_full_name => 'TEST atomic request fixture', p_email => 'test@example.invalid',
  p_unit => 'pristine_cleaning', p_service_type => 'TEST only')::text, true);
select public.update_customer_service_request(
  current_setting('test.request_id')::uuid,'TEST updated',null,'test@example.invalid',
  'English','TEST area','pristine_cleaning','qualified','TEST updated service',null,null);
do $$ declare r public.service_requests%rowtype; e public.request_events%rowtype; n bigint; begin
  select * into strict r from public.service_requests where id=current_setting('test.request_id')::uuid;
  if r.status <> 'qualified' then raise exception 'Status was not updated'; end if;
  select * into strict e from public.request_events where service_request_id=r.id and event_type='status_updated';
  if e.created_by is distinct from auth.uid()::text or e.from_status <> 'new' or e.to_status <> 'qualified' then
    raise exception 'Incorrect audit identity or transition';
  end if;
  select count(*) into n from public.request_events where service_request_id=r.id;
  perform public.update_customer_service_request(r.id,'TEST updated',null,'test@example.invalid',
    'English','TEST area','pristine_cleaning','qualified','TEST updated service',null,null);
  if (select count(*) from public.request_events where service_request_id=r.id) <> n then
    raise exception 'Unchanged status created a duplicate event';
  end if;
  perform public.update_customer_service_request(r.id,'TEST updated',null,'test@example.invalid',
    'English','TEST area','prime_living','qualified','TEST updated service',null,null);
  if not exists(select 1 from public.request_events where service_request_id=r.id
    and event_type='unit_reassigned' and created_by=auth.uid()::text
    and detail->>'previous_unit'='pristine_cleaning' and detail->>'new_unit'='prime_living') then
    raise exception 'Unit reassignment was not attributed';
  end if;
end $$;

-- Force the audit write to fail: earlier customer and request updates must roll back too.
reset role;
revoke insert on public.request_events from authenticated;
set local role authenticated;
do $$ declare rejected boolean := false; r public.service_requests%rowtype; begin
  begin
    perform public.update_customer_service_request(current_setting('test.request_id')::uuid,
      'MUST NOT PERSIST',null,'test@example.invalid','English','TEST area',
      'prime_living','quoted','MUST NOT PERSIST',null,null);
  exception when insufficient_privilege then rejected := true;
  end;
  if not rejected then raise exception 'Expected audit denial'; end if;
  select * into strict r from public.service_requests where id=current_setting('test.request_id')::uuid;
  if r.status <> 'qualified' or r.service_type <> 'TEST updated service'
    or (select full_name from public.customers where id=r.customer_id) <> 'TEST updated' then
    raise exception 'Audit failure left partial updates';
  end if;
end $$;
reset role;
select set_config('request.jwt.claims','{"role":"authenticated"}',true);
set local role authenticated;
do $$ declare rejected boolean := false; begin
  begin
    perform public.update_customer_service_request(current_setting('test.request_id')::uuid,
      'DENIED',null,'test@example.invalid','English',null,'prime_living','quoted','DENIED',null,null);
  exception when raise_exception then rejected := true; end;
  if not rejected then raise exception 'Non-staff request update accepted'; end if;
  if has_function_privilege('anon','public.update_customer_service_request(uuid,text,text,text,text,text,public.business_unit,public.request_status,text,text,timestamptz)','EXECUTE') then
    raise exception 'Anonymous execute permission';
  end if;
end $$;
reset role;
rollback;
select 'passed: attributed status and unit history, no duplicate event, atomic rollback, non-staff and anonymous denial' as request_update_checks;
