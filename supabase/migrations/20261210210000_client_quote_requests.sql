-- Track requests initiated by a verified client without granting access to their CRM customer record.
create table public.client_quote_request_links (
  user_id uuid not null references auth.users(id) on delete cascade,
  request_key uuid not null,
  request_id uuid not null unique references public.service_requests(id) on delete cascade,
  primary key (user_id, request_key)
);

alter table public.client_quote_request_links enable row level security;
revoke all on public.client_quote_request_links from public, anon, authenticated;

create function public.submit_client_quote_request(p_key uuid, p_service text, p_area text, p_details text)
returns uuid
language plpgsql security definer
set search_path = ''
as $$
declare
  actor uuid := auth.uid();
  account auth.users%rowtype;
  customer uuid;
  request uuid;
  unit public.business_unit;
  service_label text;
begin
  select * into account from auth.users where id = actor;
  if account.email_confirmed_at is null or nullif(account.email, '') is null then
    raise exception 'Verified client account required';
  end if;

  p_area := btrim(coalesce(p_area, ''));
  p_details := btrim(coalesce(p_details, ''));
  if p_key is null or length(p_area) not between 1 and 80 or length(p_details) not between 1 and 1000 then
    raise exception 'Invalid quote request details';
  end if;

  select entry.unit::public.business_unit, entry.label into unit, service_label
  from (values
    ('cleaning', 'pristine_cleaning', 'SZ Pristine Cleaning'),
    ('relocations', 'prime_relocations', 'SZ Prime Relocations'),
    ('accommodation', 'prime_living', 'SZ Prime Living Accommodations'),
    ('facilities', 'prime_facilities', 'SZ Prime Facilities'),
    ('plug-connect', 'prime_plug_connect', 'SZ Prime Plug-Connect'),
    ('tech-hub', 'prime_tech_hub', 'SZ Prime Tech Hub'),
    ('business-support', 'prime_business_solutions', 'SZ Prime Business Solutions')
  ) as entry(slug, unit, label) where entry.slug = p_service;
  if unit is null then raise exception 'Unknown service'; end if;

  -- Serialize retries and first-time CRM intake for this client.
  perform pg_advisory_xact_lock(hashtextextended(actor::text, 0));
  select request_id into request from public.client_quote_request_links where user_id = actor and request_key = p_key;
  if request is not null then return request; end if;

  select customer_id into customer from public.client_customer_links where user_id = actor;
  if customer is null then
    select r.customer_id into customer
    from public.client_quote_request_links as link
    join public.service_requests as r on r.id = link.request_id
    where link.user_id = actor
    order by r.created_at desc, r.id desc limit 1;
  end if;
  if customer is null then
    insert into public.customers (full_name, email)
    values (coalesce(nullif(left(btrim(account.raw_user_meta_data->>'full_name'), 100), ''), account.email), account.email)
    returning id into customer;
  end if;

  insert into public.service_requests (customer_id, unit, service_type, description, source)
  values (customer, unit, service_label, 'Area: ' || p_area || chr(10) || chr(10) || p_details, 'client_portal')
  returning id into request;
  insert into public.client_quote_request_links (user_id, request_key, request_id)
  values (actor, p_key, request);
  insert into public.request_events (service_request_id, event_type, to_status, detail, created_by)
  values (request, 'request_created', 'new', jsonb_build_object('source', 'client_portal', 'customer_id', customer), actor::text);

  return request;
end;
$$;

create function public.list_client_quote_requests(p_offset integer default 0)
returns table (id uuid, service text, status public.request_status, created_at timestamptz)
language sql stable security definer
set search_path = ''
as $$
  select r.id, r.service_type, r.status, r.created_at
  from public.client_quote_request_links as link
  join auth.users as account on account.id = link.user_id
  join public.service_requests as r on r.id = link.request_id
  where link.user_id = (select auth.uid()) and account.email_confirmed_at is not null
  order by r.created_at desc, r.id desc
  limit 26 offset greatest(coalesce(p_offset, 0), 0)
$$;

revoke all on function public.submit_client_quote_request(uuid, text, text, text) from public, anon;
revoke all on function public.list_client_quote_requests(integer) from public, anon;
grant execute on function public.submit_client_quote_request(uuid, text, text, text) to authenticated;
grant execute on function public.list_client_quote_requests(integer) to authenticated;
