-- Save the profile, request and attributed history in one RLS-protected transaction.
create or replace function public.update_customer_service_request(
  p_request_id uuid,
  p_full_name text,
  p_phone text,
  p_email text,
  p_preferred_language text,
  p_location_text text,
  p_unit public.business_unit,
  p_status public.request_status,
  p_service_type text,
  p_description text,
  p_preferred_date timestamptz
)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_current public.service_requests%rowtype;
  v_actor uuid := auth.uid();
begin
  if v_actor is null or not public.is_active_staff() then
    raise exception 'Active SZ Prime staff access required';
  end if;
  if nullif(trim(p_full_name), '') is null or nullif(trim(p_service_type), '') is null then
    raise exception 'Customer name and service requested are required';
  end if;
  if p_unit is null or p_status is null then
    raise exception 'Business unit and request status are required';
  end if;
  if nullif(trim(p_phone), '') is null and nullif(trim(p_email), '') is null then
    raise exception 'At least one customer contact method is required';
  end if;

  select * into strict v_current from public.service_requests
    where id = p_request_id for update;

  update public.customers set
    full_name = trim(p_full_name), phone = nullif(trim(p_phone), ''),
    email = nullif(trim(p_email), ''), preferred_language = p_preferred_language,
    location_text = nullif(trim(p_location_text), '')
    where id = v_current.customer_id;
  if not found then raise exception 'Unable to update the customer'; end if;

  update public.service_requests set
    unit = p_unit, status = p_status, service_type = trim(p_service_type),
    description = nullif(trim(p_description), ''), preferred_date = p_preferred_date,
    updated_at = now()
    where id = p_request_id;

  if v_current.status <> p_status or v_current.unit <> p_unit then
    insert into public.request_events (
      service_request_id, event_type, from_status, to_status, detail, created_by
    ) values (
      p_request_id,
      case when v_current.status <> p_status then 'status_updated' else 'unit_reassigned' end,
      v_current.status, p_status,
      jsonb_build_object('previous_unit', v_current.unit, 'new_unit', p_unit),
      v_actor::text
    );
  end if;
end;
$$;

revoke all on function public.update_customer_service_request(uuid,text,text,text,text,text,public.business_unit,public.request_status,text,text,timestamptz) from public, anon;
grant execute on function public.update_customer_service_request(uuid,text,text,text,text,text,public.business_unit,public.request_status,text,text,timestamptz) to authenticated;
