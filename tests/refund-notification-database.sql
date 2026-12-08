-- Run within BEGIN/ROLLBACK, after installing the proposed migration in that
-- same transaction. Nothing here contacts Yoco or changes a payment receipt.
select set_config('test.refund_checkout',(select provider_reference from public.payments where provider='yoco' and status='paid'
  and metadata->>'processing_mode'='test' and amount>=2 order by amount limit 1),true);
select set_config('test.refund_admin',(select user_id::text from public.staff_profiles where active and role='admin' limit 1),true);
select set_config('request.jwt.claims','{"role":"service_role"}',true);
set local role service_role;
do $$ declare first_id uuid; again_id uuid; rejected boolean:=false; begin
  first_id:=public.capture_yoco_refund_notification('TEST-REFUND-EVENT','TEST-REFUND-ID',current_setting('test.refund_checkout'),
    'test','succeeded',100,'ZAR',100,'2026-12-08T10:00:00Z',repeat('a',64));
  again_id:=public.capture_yoco_refund_notification('TEST-REFUND-EVENT','TEST-REFUND-ID',current_setting('test.refund_checkout'),
    'test','succeeded',100,'ZAR',100,'2026-12-08T10:00:00Z',repeat('a',64));
  if first_id<>again_id then raise exception 'Duplicate delivery appended evidence'; end if;
  perform public.capture_yoco_refund_notification('TEST-REFUND-EVENT','TEST-REFUND-ID',current_setting('test.refund_checkout'),
    'test','failed',100,'ZAR',100,'2026-12-08T10:00:00Z',repeat('b',64));
  perform public.capture_yoco_refund_notification('TEST-ORPHAN-EVENT','TEST-ORPHAN-ID','TEST-MISSING-CHECKOUT',
    'test','succeeded',100,'ZAR',null,'2026-12-08T10:00:00Z',repeat('c',64));
  perform public.capture_yoco_refund_notification('TEST-MODE-EVENT','TEST-MODE-ID',current_setting('test.refund_checkout'),
    'live','succeeded',100,'ZAR',null,'2026-12-08T10:00:00Z',repeat('d',64));
  begin perform public.capture_yoco_refund_notification('TEST-INVALID-EVENT','TEST-INVALID-ID',current_setting('test.refund_checkout'),
    'test','succeeded',0,'ZAR',null,'2026-12-08T10:00:00Z',repeat('e',64));
  exception when raise_exception then rejected:=true; end;
  if not rejected then raise exception 'Invalid zero amount accepted'; end if;
end $$;
reset role;
do $$ begin
  if (select count(*) from public.yoco_refund_notifications where event_id like 'TEST-%')<>4 then raise exception 'Unexpected event count'; end if;
  if not exists(select 1 from public.yoco_refund_notifications where event_id='TEST-REFUND-EVENT' and payment_id is not null) then raise exception 'Receipt match missing'; end if;
  if exists(select 1 from public.yoco_refund_notifications where event_id in ('TEST-MODE-EVENT','TEST-ORPHAN-EVENT') and payment_id is not null) then
    raise exception 'Orphan or environment mismatch linked incorrectly'; end if;
  if has_table_privilege('service_role','public.yoco_refund_notifications','INSERT') then raise exception 'Service bypass of checked intake'; end if;
end $$;
select set_config('request.jwt.claims',jsonb_build_object('role','authenticated','sub',current_setting('test.refund_admin'),'aal','aal2')::text,true);
set local role authenticated;
do $$ begin
  if not public.is_admin_staff() or (select count(*) from public.yoco_refund_notifications where event_id like 'TEST-%')<>4 then raise exception 'Admin cannot review evidence'; end if;
  if has_table_privilege('authenticated','public.yoco_refund_notifications','INSERT')
    or has_table_privilege('authenticated','public.yoco_refund_notifications','UPDATE')
    or has_table_privilege('authenticated','public.yoco_refund_notifications','DELETE')
    or has_function_privilege('authenticated','public.capture_yoco_refund_notification(text,text,text,text,text,bigint,text,bigint,timestamptz,text)','EXECUTE') then
    raise exception 'Client can forge evidence'; end if;
end $$;
reset role;
select set_config('request.jwt.claims',jsonb_build_object('role','authenticated','sub',current_setting('test.refund_admin'),'aal','aal1')::text,true);
set local role authenticated;
do $$ begin if (select count(*) from public.yoco_refund_notifications)>0 then raise exception 'MFA bypass exposed evidence'; end if; end $$;
reset role;
select set_config('request.jwt.claims','{"role":"authenticated","aal":"aal2"}',true);
set local role authenticated;
do $$ begin if (select count(*) from public.yoco_refund_notifications)>0 then raise exception 'Non-staff evidence access'; end if; end $$;
reset role;
do $$ begin
  if has_table_privilege('anon','public.yoco_refund_notifications','SELECT')
    or has_function_privilege('anon','public.capture_yoco_refund_notification(text,text,text,text,text,bigint,text,bigint,timestamptz,text)','EXECUTE') then
    raise exception 'Anonymous evidence access'; end if;
end $$;
