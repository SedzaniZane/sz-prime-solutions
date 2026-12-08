-- Privileged session inside BEGIN/ROLLBACK. Prepend the migration in the same
-- transaction for pre-rollout validation. All fixtures and credits roll back.
select set_config('test.credit_admin',(select user_id::text from public.staff_profiles where active and role='admin' limit 1),true);
select set_config('test.credit_invoice',(select i.id::text from public.invoices i where mode='test' and total>=2
  and not exists(select 1 from public.payments p where p.quotation_id=i.quotation_id and p.provider='yoco' and p.status='pending')
  order by issued_at desc limit 1),true);
select set_config('test.credit_total',(select total::text from public.invoices where id=current_setting('test.credit_invoice')::uuid),true);
select set_config('request.jwt.claims',jsonb_build_object('role','authenticated','sub',current_setting('test.credit_admin'),'aal','aal2')::text,true);
set local role authenticated;
do $$ declare credit_id uuid; rejected boolean; begin
  if not public.is_admin_staff() then raise exception 'Missing admin fixture'; end if;
  credit_id:=public.issue_invoice_credit_note(current_setting('test.credit_invoice')::uuid,1,'TEST-ROLLBACK-CREDIT','Synthetic rollback-only price reduction');
  if public.issue_invoice_credit_note(current_setting('test.credit_invoice')::uuid,1,'test-rollback-credit','Synthetic rollback-only price reduction')<>credit_id then
    raise exception 'Retry created another credit note'; end if;
  if not exists(select 1 from public.invoice_credit_notes where id=credit_id and amount=1 and mode='test'
    and issued_by=auth.uid() and invoice_snapshot->>'id'=current_setting('test.credit_invoice')) then raise exception 'Incorrect credit snapshot or actor'; end if;
  if not exists(select 1 from public.request_events where event_type='credit_note_issued' and detail->>'credit_note_id'=credit_id::text
    and created_by=auth.uid()::text) then raise exception 'Credit audit missing'; end if;
  rejected:=false;begin perform public.issue_invoice_credit_note(current_setting('test.credit_invoice')::uuid,
    current_setting('test.credit_total')::numeric,'TEST-ROLLBACK-OVER','Synthetic test');
  exception when raise_exception then rejected:=true;end;
  if not rejected then raise exception 'Over-credit permitted'; end if;
  rejected:=false;begin perform public.reserve_invoice_checkout(current_setting('test.credit_invoice')::uuid,'test');
  exception when raise_exception then rejected:=sqlerrm like '%collection is on hold%';end;
  if not rejected then raise exception 'Checkout hold bypass'; end if;
  rejected:=false;begin perform public.record_invoice_eft(current_setting('test.credit_invoice')::uuid,1,'TEST-ROLLBACK-EFT',now());
  exception when raise_exception then rejected:=sqlerrm like '%collection is on hold%';end;
  if not rejected then raise exception 'EFT hold bypass'; end if;
  if has_function_privilege('authenticated','public.reserve_invoice_checkout_before_credits(uuid,text)','EXECUTE')
    or has_function_privilege('authenticated','public.record_invoice_eft_before_credits(uuid,numeric,text,timestamptz)','EXECUTE')
    or has_table_privilege('authenticated','public.invoice_credit_notes','UPDATE')
    or has_table_privilege('authenticated','public.invoice_credit_notes','INSERT')
    or has_table_privilege('authenticated','public.invoice_credit_notes','DELETE') then raise exception 'Direct credit/collection bypass'; end if;
end $$;
reset role;
-- A provider reservation must block any further credit before it is resolved.
insert into public.payments(service_request_id,quotation_id,provider,amount,currency,status,metadata)
  select q.service_request_id,i.quotation_id,'yoco',1,i.currency,'pending',jsonb_build_object('processing_mode',i.mode,'credit_test_fixture',true)
  from public.invoices i join public.quotations q on q.id=i.quotation_id where i.id=current_setting('test.credit_invoice')::uuid;
set local role authenticated;
do $$ declare rejected boolean:=false; begin
  begin perform public.issue_invoice_credit_note(current_setting('test.credit_invoice')::uuid,1,'TEST-PENDING-CREDIT','Synthetic test');
  exception when raise_exception then rejected:=sqlerrm like '%pending Yoco%';end;
  if not rejected then raise exception 'Pending checkout allowed credit';end if;
end $$;
reset role;
select set_config('request.jwt.claims',jsonb_build_object('role','authenticated','sub',current_setting('test.credit_admin'),'aal','aal1')::text,true);
set local role authenticated;
do $$ begin if (select count(*) from public.invoice_credit_notes)>0 then raise exception 'MFA bypass'; end if; end $$;
reset role;
select set_config('request.jwt.claims','{"role":"authenticated","aal":"aal2"}',true);
set local role authenticated;
do $$ declare rejected boolean:=false; begin
  if (select count(*) from public.invoice_credit_notes)>0 then raise exception 'Non-staff credit exposure'; end if;
  begin perform public.issue_invoice_credit_note(current_setting('test.credit_invoice')::uuid,1,'TEST-NONSTAFF-CREDIT','Synthetic test');
  exception when raise_exception then rejected:=true;end;
  if not rejected then raise exception 'Non-staff issuance allowed';end if;
end $$;
reset role;
do $$ begin
  if (select total from public.invoices where id=current_setting('test.credit_invoice')::uuid)<>current_setting('test.credit_total')::numeric then
    raise exception 'Original invoice total changed';end if;
  if has_table_privilege('anon','public.invoice_credit_notes','SELECT')
    or has_function_privilege('anon','public.issue_invoice_credit_note(uuid,numeric,text,text)','EXECUTE') then raise exception 'Anonymous credit access';end if;
end $$;
