-- Privileged session. Prepend the proposed migration within this transaction
-- when validating before rollout. All case/event writes must be rolled back.
select set_config('test.adjustment_admin', (select user_id::text from public.staff_profiles where active and role='admin' limit 1),true);
select set_config('test.adjustment_payment', (select id::text from public.payments where status='paid' and currency='ZAR'
  and amount>=2 and metadata->>'processing_mode'='test' order by amount limit 1),true);
select set_config('request.jwt.claims',jsonb_build_object('role','authenticated','sub',current_setting('test.adjustment_admin'),'aal','aal2')::text,true);
set local role authenticated;
do $$ declare r uuid; d uuid; rejected boolean; original numeric; begin
  if not coalesce(public.is_admin_staff(),false) then raise exception 'Missing MFA-qualified admin test fixture'; end if;
  select amount into strict original from public.payments where id=current_setting('test.adjustment_payment')::uuid;
  r:=public.open_payment_adjustment(current_setting('test.adjustment_payment')::uuid,'refund',1,'TEST-ROLLBACK-REFUND','Synthetic rollback-only test');
  if public.open_payment_adjustment(current_setting('test.adjustment_payment')::uuid,'refund',1,'test-rollback-refund','Synthetic rollback-only test')<>r then
    raise exception 'Retry created another case'; end if;
  rejected:=false; begin
    perform public.open_payment_adjustment(current_setting('test.adjustment_payment')::uuid,'refund',original,'TEST-ROLLBACK-OVER','Synthetic rollback-only test');
  exception when raise_exception then rejected:=true; end;
  if not rejected then raise exception 'Cumulative over-refund allowed'; end if;
  rejected:=false; begin perform public.record_payment_adjustment_event(r,'confirmed','TEST-EVIDENCE','Synthetic test');
  exception when raise_exception then rejected:=true; end;
  if not rejected then raise exception 'Skipped approval allowed'; end if;
  perform public.record_payment_adjustment_event(r,'approved','TEST-APPROVAL','Synthetic test');
  perform public.record_payment_adjustment_event(r,'processing','TEST-PROVIDER','Synthetic test');
  d:=public.open_payment_adjustment(current_setting('test.adjustment_payment')::uuid,'dispute',original,'TEST-ROLLBACK-DISPUTE','Synthetic rollback-only test');
  rejected:=false; begin
    perform public.open_payment_adjustment(current_setting('test.adjustment_payment')::uuid,'refund',1,'TEST-ROLLBACK-BLOCK','Synthetic rollback-only test');
  exception when raise_exception then rejected:=true; end;
  if not rejected then raise exception 'Open dispute did not block new refund'; end if;
  perform public.record_payment_adjustment_event(r,'confirmed','TEST-PROVIDER','Synthetic test');
  perform public.record_payment_adjustment_event(r,'confirmed','TEST-PROVIDER','Synthetic test');
  if (select count(*) from public.payment_adjustment_events where case_id=r)<>4 then raise exception 'Duplicate outcome appended history'; end if;
  perform public.record_payment_adjustment_event(d,'lost','TEST-DISPUTE','Synthetic test');
  rejected:=false; begin perform public.record_payment_adjustment_event(r,'failed','TEST-FAIL','Synthetic test');
  exception when raise_exception then rejected:=true; end;
  if not rejected then raise exception 'Terminal outcome regressed'; end if;
  if (select amount from public.payments where id=current_setting('test.adjustment_payment')::uuid)<>original then raise exception 'Receipt changed'; end if;
  if has_table_privilege('authenticated','public.payment_adjustment_events','INSERT')
    or has_table_privilege('authenticated','public.payment_adjustment_events','UPDATE')
    or has_table_privilege('authenticated','public.payment_adjustment_events','DELETE')
    or has_table_privilege('authenticated','public.payment_adjustment_cases','INSERT')
    or has_table_privilege('authenticated','public.payment_adjustment_cases','DELETE') then raise exception 'Direct write privilege'; end if;
end $$;
reset role;
select set_config('request.jwt.claims',jsonb_build_object('role','authenticated','sub',current_setting('test.adjustment_admin'),'aal','aal1')::text,true);
set local role authenticated;
do $$ begin
  if public.is_admin_staff() then raise exception 'MFA bypass on enrolled admin'; end if;
  if (select count(*) from public.payment_adjustment_cases)>0 then raise exception 'AAL1 case exposure'; end if;
end $$;
reset role;
select set_config('request.jwt.claims','{"role":"authenticated","aal":"aal2"}',true);
set local role authenticated;
do $$ declare rejected boolean:=false; begin
  if (select count(*) from public.payment_adjustment_cases)>0 or (select count(*) from public.payment_adjustment_events)>0 then
    raise exception 'Non-staff data exposure'; end if;
  begin perform public.open_payment_adjustment(current_setting('test.adjustment_payment')::uuid,'refund',1,'TEST-NONSTAFF','Synthetic test');
  exception when raise_exception then rejected:=true; end;
  if not rejected then raise exception 'Non-staff RPC access'; end if;
end $$;
reset role;
do $$ begin
  if has_function_privilege('anon','public.open_payment_adjustment(uuid,text,numeric,text,text)','EXECUTE')
    or has_table_privilege('anon','public.payment_adjustment_cases','SELECT') then raise exception 'Anonymous access'; end if;
end $$;
