-- Evidence register only: these functions never call Yoco or send funds.
-- Original receipts remain immutable. Events are append-only through checked RPCs.
create table public.payment_adjustment_cases (
  id uuid primary key default gen_random_uuid(),
  payment_id uuid not null references public.payments(id) on delete restrict,
  kind text not null check (kind in ('refund','dispute')),
  amount numeric(12,2) not null check (amount > 0 and amount::text not in ('NaN','Infinity','-Infinity')),
  case_reference text not null check (length(case_reference) between 3 and 120),
  reason text not null check (length(reason) between 3 and 1000),
  created_by uuid not null references auth.users(id) on delete restrict,
  created_at timestamptz not null default now()
);
create unique index payment_adjustment_case_reference on public.payment_adjustment_cases(lower(case_reference));
create table public.payment_adjustment_events (
  id bigint generated always as identity primary key,
  case_id uuid not null references public.payment_adjustment_cases(id) on delete restrict,
  status text not null check (status in ('requested','approved','processing','confirmed','failed','cancelled','open','won','lost')),
  evidence_reference text not null check (length(evidence_reference) between 3 and 200),
  note text not null check (length(note) between 3 and 1000),
  recorded_by uuid not null references auth.users(id) on delete restrict,
  recorded_at timestamptz not null default now()
);
create index payment_adjustment_events_case on public.payment_adjustment_events(case_id,id desc);
alter table public.payment_adjustment_cases enable row level security;
alter table public.payment_adjustment_events enable row level security;
revoke all on public.payment_adjustment_cases, public.payment_adjustment_events from public, anon, authenticated;
grant select on public.payment_adjustment_cases, public.payment_adjustment_events to authenticated;
create policy "admins read adjustment cases" on public.payment_adjustment_cases for select to authenticated using (public.is_admin_staff());
create policy "admins read adjustment events" on public.payment_adjustment_events for select to authenticated using (public.is_admin_staff());

create function public.open_payment_adjustment(p_payment_id uuid, p_kind text, p_amount numeric, p_case_reference text, p_reason text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare p public.payments%rowtype; existing public.payment_adjustment_cases%rowtype; case_id uuid; reserved numeric;
begin
  if not coalesce(public.is_admin_staff(),false) then raise exception 'Admin access required'; end if;
  -- One lock serialises requests and status changes across all cases on this receipt.
  select * into strict p from public.payments where id=p_payment_id for update;
  if p.status <> 'paid' or p.currency <> 'ZAR' or coalesce(p.metadata->>'processing_mode','') not in ('test','live') then
    raise exception 'A paid ZAR receipt with a known environment is required'; end if;
  if p_kind is null or p_kind not in ('refund','dispute') or p_amount is null or p_amount <= 0
    or p_amount::text in ('NaN','Infinity','-Infinity') or p_amount <> round(p_amount,2) then raise exception 'Invalid kind or amount'; end if;
  if length(trim(coalesce(p_case_reference,''))) not between 3 and 120 or length(trim(coalesce(p_reason,''))) not between 3 and 1000 then
    raise exception 'Enter a case reference and reason'; end if;
  select * into existing from public.payment_adjustment_cases where lower(case_reference)=lower(trim(p_case_reference));
  if found then
    if existing.payment_id<>p.id or existing.kind<>p_kind or existing.amount<>p_amount or existing.reason<>trim(p_reason) then
      raise exception 'Case reference already used with different details'; end if;
    return existing.id;
  end if;
  if p_kind='refund' and exists (
    select 1 from public.payment_adjustment_cases c cross join lateral
      (select status from public.payment_adjustment_events e where e.case_id=c.id order by id desc limit 1) s
    where c.payment_id=p.id and c.kind='dispute' and s.status in ('open','lost')
  ) then raise exception 'Resolve the dispute and review chargeback exposure before another refund'; end if;
  select coalesce(sum(c.amount),0) into reserved from public.payment_adjustment_cases c cross join lateral
    (select status from public.payment_adjustment_events e where e.case_id=c.id order by id desc limit 1) s
    where c.payment_id=p.id and c.kind='refund' and s.status in ('requested','approved','processing','confirmed');
  -- Disputes may overlap an existing refund: preserve the real claim and flag exposure.
  if p_amount>p.amount or (p_kind='refund' and reserved+p_amount>p.amount) then raise exception 'Amount exceeds the unallocated original receipt'; end if;
  insert into public.payment_adjustment_cases(payment_id,kind,amount,case_reference,reason,created_by)
    values(p.id,p_kind,p_amount,trim(p_case_reference),trim(p_reason),auth.uid()) returning id into case_id;
  insert into public.payment_adjustment_events(case_id,status,evidence_reference,note,recorded_by)
    values(case_id,case when p_kind='refund' then 'requested' else 'open' end,trim(p_case_reference),trim(p_reason),auth.uid());
  return case_id;
end $$;

create function public.record_payment_adjustment_event(p_case_id uuid, p_status text, p_evidence_reference text, p_note text)
returns void language plpgsql security definer set search_path = '' as $$
declare c public.payment_adjustment_cases%rowtype; previous public.payment_adjustment_events%rowtype;
begin
  if not coalesce(public.is_admin_staff(),false) then raise exception 'Admin access required'; end if;
  select * into strict c from public.payment_adjustment_cases where id=p_case_id;
  perform 1 from public.payments where id=c.payment_id for update;
  select * into strict previous from public.payment_adjustment_events where case_id=c.id order by id desc limit 1;
  if length(trim(coalesce(p_evidence_reference,''))) not between 3 and 200 or length(trim(coalesce(p_note,''))) not between 3 and 1000 then
    raise exception 'Enter evidence and a review note'; end if;
  if previous.status=p_status then
    if previous.evidence_reference<>trim(p_evidence_reference) or previous.note<>trim(p_note) then
      raise exception 'Outcome already recorded with different evidence'; end if;
    return;
  end if;
  if p_status is null or not (
    (c.kind='refund' and ((previous.status='requested' and p_status in ('approved','cancelled'))
      or (previous.status='approved' and p_status in ('processing','cancelled'))
      or (previous.status='processing' and p_status in ('confirmed','failed'))))
    or (c.kind='dispute' and previous.status='open' and p_status in ('won','lost'))
  ) then raise exception 'Invalid or terminal status transition'; end if;
  if c.kind='refund' and p_status in ('approved','processing') and exists (
    select 1 from public.payment_adjustment_cases d cross join lateral
      (select status from public.payment_adjustment_events e where e.case_id=d.id order by id desc limit 1) s
      where d.payment_id=c.payment_id and d.kind='dispute' and s.status in ('open','lost')
  ) then raise exception 'Disputed receipt: review before approving or processing a refund'; end if;
  -- Already processing refunds may complete after a dispute opens: keep that evidence.
  insert into public.payment_adjustment_events(case_id,status,evidence_reference,note,recorded_by)
    values(c.id,p_status,trim(p_evidence_reference),trim(p_note),auth.uid());
end $$;
revoke all on function public.open_payment_adjustment(uuid,text,numeric,text,text) from public,anon;
revoke all on function public.record_payment_adjustment_event(uuid,text,text,text) from public,anon;
grant execute on function public.open_payment_adjustment(uuid,text,numeric,text,text) to authenticated;
grant execute on function public.record_payment_adjustment_event(uuid,text,text,text) to authenticated;
