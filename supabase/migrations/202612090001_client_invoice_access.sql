-- Link customer accounts only after staff verify who should see the existing records.
-- A matching email address alone does not grant access to a customer record.
create table public.client_customer_links (
  user_id uuid primary key references auth.users(id) on delete cascade,
  customer_id uuid not null unique references public.customers(id) on delete cascade,
  created_at timestamptz not null default now()
);

alter table public.client_customer_links enable row level security;
revoke all on public.client_customer_links from public, anon, authenticated;

create function public.list_client_invoices(p_offset integer default 0)
returns table (
  invoice_number text,
  issued_at timestamptz,
  service_type text,
  currency text,
  total numeric
)
language sql stable security definer
set search_path = ''
as $$
  select invoice.invoice_number, invoice.issued_at, invoice.service_type, invoice.currency, invoice.total
  from public.client_customer_links as link
  join auth.users as account on account.id = link.user_id
  join public.service_requests as request on request.customer_id = link.customer_id
  join public.quotations as quotation on quotation.service_request_id = request.id
  join public.invoices as invoice on invoice.quotation_id = quotation.id
  where link.user_id = (select auth.uid())
    and account.email_confirmed_at is not null
    and invoice.mode = 'live'
  order by invoice.issued_at desc, invoice.invoice_number desc
  limit 26 offset greatest(coalesce(p_offset, 0), 0)
$$;

revoke all on function public.list_client_invoices(integer) from public, anon, authenticated;
grant execute on function public.list_client_invoices(integer) to authenticated;
