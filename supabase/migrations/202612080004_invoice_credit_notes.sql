-- Credit notes reduce charges, not receipts. Collection is held for review.
create sequence public.credit_note_number_sequence;
create table public.invoice_credit_notes (
  id uuid primary key default gen_random_uuid(),
  invoice_id uuid not null references public.invoices(id) on delete restrict,
  credit_note_number text not null unique,
  request_reference text not null check(length(request_reference) between 3 and 120),
  amount numeric(12,2) not null check(amount>0 and amount::text not in ('NaN','Infinity','-Infinity')),
  reason text not null check(length(reason) between 3 and 1000),
  mode text not null check(mode in ('test','live')),
  currency text not null check(currency='ZAR'),
  invoice_snapshot jsonb not null,
  issued_by uuid not null references auth.users(id) on delete restrict,
  issued_at timestamptz not null default now()
);
create unique index credit_note_request_reference on public.invoice_credit_notes(invoice_id,lower(request_reference));
alter table public.invoice_credit_notes enable row level security;
revoke all on public.invoice_credit_notes from public,anon,authenticated,service_role;
revoke all on sequence public.credit_note_number_sequence from public,anon,authenticated,service_role;
grant select on public.invoice_credit_notes to authenticated;
create policy "active staff read invoice credits" on public.invoice_credit_notes for select to authenticated using(public.is_active_staff());

create function public.issue_invoice_credit_note(p_invoice_id uuid,p_amount numeric,p_reference text,p_reason text)
returns uuid language plpgsql security definer set search_path='' as $$
declare i public.invoices%rowtype; existing public.invoice_credit_notes%rowtype; credited numeric; result_id uuid; number_text text; request_id uuid;
begin
  if not coalesce(public.is_admin_staff(),false) then raise exception 'Admin access required'; end if;
  select * into strict i from public.invoices where id=p_invoice_id;
  select service_request_id into strict request_id from public.quotations where id=i.quotation_id for update;
  if i.currency<>'ZAR' then raise exception 'Only ZAR invoice credits are supported'; end if;
  if p_amount is null or p_amount<=0 or p_amount::text in ('NaN','Infinity','-Infinity') or p_amount<>round(p_amount,2) then
    raise exception 'Enter a positive amount with at most two decimal places'; end if;
  if length(trim(coalesce(p_reference,''))) not between 3 and 120 or length(trim(coalesce(p_reason,''))) not between 3 and 1000 then
    raise exception 'Enter an adjustment reference and reason'; end if;
  select * into existing from public.invoice_credit_notes where invoice_id=i.id and lower(request_reference)=lower(trim(p_reference));
  if found then
    if existing.amount<>p_amount or existing.reason<>trim(p_reason) then raise exception 'Adjustment reference already used with different details'; end if;
    return existing.id;
  end if;
  if exists(select 1 from public.payments where quotation_id=i.quotation_id and provider='yoco' and status='pending') then
    raise exception 'Resolve the pending Yoco checkout before issuing a credit'; end if;
  select coalesce(sum(amount),0) into credited from public.invoice_credit_notes where invoice_id=i.id;
  if credited+p_amount>i.total then raise exception 'Credit exceeds the remaining invoice charges'; end if;
  number_text:=nextval('public.credit_note_number_sequence'::regclass)::text;
  insert into public.invoice_credit_notes(invoice_id,credit_note_number,request_reference,amount,reason,mode,currency,invoice_snapshot,issued_by)
    values(i.id,'SZC-'||to_char(now() at time zone 'Africa/Johannesburg','YYYYMM')||'-'||lpad(number_text,greatest(4,length(number_text)),'0'),
      trim(p_reference),p_amount,trim(p_reason),i.mode,i.currency,to_jsonb(i),auth.uid()) returning id into result_id;
  insert into public.request_events(service_request_id,event_type,detail,created_by)
    values(request_id,'credit_note_issued',jsonb_build_object('credit_note_id',result_id,'invoice_id',i.id,'amount',p_amount,'mode',i.mode),auth.uid()::text);
  return result_id;
end $$;
revoke all on function public.issue_invoice_credit_note(uuid,numeric,text,text) from public,anon;
grant execute on function public.issue_invoice_credit_note(uuid,numeric,text,text) to authenticated;

-- Existing payment actions share the quotation lock with credit issuance.
-- Keep originals private so no caller can bypass the collection hold.
alter function public.reserve_invoice_checkout(uuid,text) rename to reserve_invoice_checkout_before_credits;
revoke all on function public.reserve_invoice_checkout_before_credits(uuid,text) from public,anon,authenticated,service_role;
create function public.reserve_invoice_checkout(p_invoice_id uuid,p_mode text)
returns uuid language plpgsql security definer set search_path='' as $$
declare quote_id uuid;
begin
  if not coalesce(public.is_active_staff(),false) then raise exception 'Active staff access required'; end if;
  select quotation_id into strict quote_id from public.invoices where id=p_invoice_id;
  perform 1 from public.quotations where id=quote_id for update;
  if exists(select 1 from public.invoice_credit_notes where invoice_id=p_invoice_id) then raise exception 'Credit note issued: payment collection is on hold for review'; end if;
  return public.reserve_invoice_checkout_before_credits(p_invoice_id,p_mode);
end $$;
revoke all on function public.reserve_invoice_checkout(uuid,text) from public,anon;
grant execute on function public.reserve_invoice_checkout(uuid,text) to authenticated;

alter function public.record_invoice_eft(uuid,numeric,text,timestamptz) rename to record_invoice_eft_before_credits;
revoke all on function public.record_invoice_eft_before_credits(uuid,numeric,text,timestamptz) from public,anon,authenticated,service_role;
create function public.record_invoice_eft(p_invoice_id uuid,p_amount numeric,p_reference text,p_received_at timestamptz)
returns uuid language plpgsql security definer set search_path='' as $$
declare quote_id uuid;
begin
  if not coalesce(public.is_active_staff(),false) then raise exception 'Active staff access required'; end if;
  select quotation_id into strict quote_id from public.invoices where id=p_invoice_id;
  perform 1 from public.quotations where id=quote_id for update;
  if exists(select 1 from public.invoice_credit_notes where invoice_id=p_invoice_id) then raise exception 'Credit note issued: payment collection is on hold for review'; end if;
  return public.record_invoice_eft_before_credits(p_invoice_id,p_amount,p_reference,p_received_at);
end $$;
revoke all on function public.record_invoice_eft(uuid,numeric,text,timestamptz) from public,anon;
grant execute on function public.record_invoice_eft(uuid,numeric,text,timestamptz) to authenticated;
