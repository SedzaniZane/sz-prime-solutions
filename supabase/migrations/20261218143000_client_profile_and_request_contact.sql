-- Add optional full birth date without inventing years or changing historical consent.
alter table public.client_account_profiles
  add column date_of_birth date
  check (date_of_birth is null or (date_of_birth >= date '0001-01-01' and date_of_birth <= current_date));

create or replace function public.submit_client_quote_request(p_key uuid, p_service text, p_area text, p_details text)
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
  client_phone text;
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
  -- Use only the verified actor's profile; never match CRM records by email or phone.
  select mobile_phone into client_phone from public.client_account_profiles where user_id = actor;
  if not found and (account.raw_user_meta_data->>'mobile_phone') ~ '^\+[1-9][0-9]{6,14}$' then
    client_phone := account.raw_user_meta_data->>'mobile_phone';
  end if;
  if customer is null then
    insert into public.customers (full_name, email, phone)
    values (coalesce(nullif(left(btrim(account.raw_user_meta_data->>'full_name'), 100), ''), account.email), account.email, client_phone)
    returning id into customer;
  elsif client_phone is not null then
    -- Fill missing contact information only; preserve staff-entered numbers.
    update public.customers c set phone = client_phone
    where c.id = customer and nullif(btrim(c.phone), '') is null
      and not exists (select 1 from public.client_customer_links l where l.customer_id = c.id and l.user_id <> actor);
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

