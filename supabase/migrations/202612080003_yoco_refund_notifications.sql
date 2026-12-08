-- Signed provider evidence, not a second refund ledger. No money is sent here.
create table public.yoco_refund_notifications (
  id uuid primary key default gen_random_uuid(),
  event_id text not null check(length(event_id) between 1 and 200),
  refund_id text not null check(length(refund_id) between 1 and 200),
  checkout_reference text not null check(length(checkout_reference) between 1 and 200),
  mode text not null check(mode in ('test','live')),
  outcome text not null check(outcome in ('succeeded','failed')),
  amount_cents bigint not null check(amount_cents>0 and amount_cents<=9007199254740991),
  currency text not null check(currency='ZAR'),
  refundable_amount_cents bigint check(refundable_amount_cents>=0 and refundable_amount_cents<=9007199254740991),
  occurred_at timestamptz not null,
  body_hash text not null check(body_hash ~ '^[0-9a-f]{64}$'),
  payment_id uuid references public.payments(id) on delete restrict,
  match_issue text not null,
  received_at timestamptz not null default now(),
  unique(mode,event_id,body_hash)
);
create index yoco_refund_notifications_payment on public.yoco_refund_notifications(payment_id);
alter table public.yoco_refund_notifications enable row level security;
revoke all on public.yoco_refund_notifications from public,anon,authenticated,service_role;
grant select on public.yoco_refund_notifications to authenticated;
create policy "admins read provider refund evidence" on public.yoco_refund_notifications for select to authenticated using(public.is_admin_staff());

create function public.capture_yoco_refund_notification(p_event_id text,p_refund_id text,p_reference text,p_mode text,
  p_outcome text,p_amount_cents bigint,p_currency text,p_refundable_amount_cents bigint,p_occurred_at timestamptz,p_body_hash text)
returns uuid language plpgsql security definer set search_path='' as $$
declare p public.payments%rowtype; existing public.yoco_refund_notifications%rowtype; result_id uuid; issue text;
begin
  if auth.role() is distinct from 'service_role' then raise exception 'Verified server access required'; end if;
  if p_event_id is null or length(trim(p_event_id)) not between 1 and 200 or p_refund_id is null or length(trim(p_refund_id)) not between 1 and 200
    or p_reference is null or length(trim(p_reference)) not between 1 and 200 or p_mode is null or p_mode not in ('test','live')
    or p_outcome is null or p_outcome not in ('succeeded','failed') or p_currency is distinct from 'ZAR'
    or p_amount_cents is null or p_amount_cents<=0 or p_amount_cents>9007199254740991
    or p_refundable_amount_cents<0 or p_refundable_amount_cents>9007199254740991
    or p_occurred_at is null or not isfinite(p_occurred_at) or p_body_hash is null or p_body_hash !~ '^[0-9a-f]{64}$' then
    raise exception 'Invalid refund evidence'; end if;
  -- Retries share one row; conflicting signed bodies retain separate evidence rows.
  select * into existing from public.yoco_refund_notifications where mode=p_mode and event_id=p_event_id and body_hash=p_body_hash;
  if found then
    if existing.refund_id is distinct from p_refund_id or existing.checkout_reference is distinct from p_reference
      or existing.outcome is distinct from p_outcome or existing.amount_cents is distinct from p_amount_cents
      or existing.currency is distinct from p_currency or existing.refundable_amount_cents is distinct from p_refundable_amount_cents
      or existing.occurred_at is distinct from p_occurred_at then raise exception 'Conflicting evidence hash'; end if;
    return existing.id;
  end if;
  select * into p from public.payments where provider='yoco' and provider_reference=p_reference;
  if not found then issue:='No matching checkout';
  elsif p.metadata->>'processing_mode' is distinct from p_mode then issue:='Environment mismatch'; p.id:=null;
  elsif p.currency is distinct from p_currency then issue:='Currency mismatch';
  elsif p.status<>'paid' then issue:='Receipt is not paid: review delivery order';
  elsif p_amount_cents>round(p.amount*100) then issue:='Refund exceeds original receipt';
  else issue:='Receipt matched: reconcile with adjustment register'; end if;
  insert into public.yoco_refund_notifications(event_id,refund_id,checkout_reference,mode,outcome,amount_cents,currency,
    refundable_amount_cents,occurred_at,body_hash,payment_id,match_issue)
  values(p_event_id,p_refund_id,p_reference,p_mode,p_outcome,p_amount_cents,p_currency,p_refundable_amount_cents,p_occurred_at,p_body_hash,p.id,issue)
  on conflict(mode,event_id,body_hash) do nothing returning id into result_id;
  if result_id is null then
    select id into strict result_id from public.yoco_refund_notifications where mode=p_mode and event_id=p_event_id and body_hash=p_body_hash;
  end if;
  return result_id;
end $$;
revoke all on function public.capture_yoco_refund_notification(text,text,text,text,text,bigint,text,bigint,timestamptz,text) from public,anon,authenticated;
grant execute on function public.capture_yoco_refund_notification(text,text,text,text,text,bigint,text,bigint,timestamptz,text) to service_role;
