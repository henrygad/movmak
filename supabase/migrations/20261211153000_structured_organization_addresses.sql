begin;

alter table public.organizations
  add column address_country text,
  add column address_state text,
  add column address_lga text,
  add column address_street text,
  add column address_additional text;

alter table public.organizations
  add constraint organizations_address_country_check
    check (address_country is null or address_country = 'Nigeria') not valid,
  add constraint organizations_address_state_length
    check (address_state is null or char_length(btrim(address_state)) between 2 and 80) not valid,
  add constraint organizations_address_lga_length
    check (address_lga is null or char_length(btrim(address_lga)) between 2 and 100) not valid,
  add constraint organizations_address_street_length
    check (address_street is null or char_length(btrim(address_street)) between 3 and 160) not valid,
  add constraint organizations_address_additional_length
    check (address_additional is null or char_length(btrim(address_additional)) between 1 and 160) not valid;

create function public.update_organization_settings_v3(
  p_website_url text,
  p_logo_url text,
  p_address_country text,
  p_address_state text,
  p_address_lga text,
  p_address_street text,
  p_address_additional text default null
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  actor record;
  formatted_address text;
begin
  select id, organization_id into actor
  from public.organization_memberships
  where user_id = (select auth.uid()) and role = 'admin' and status = 'active';
  if not found then raise exception 'organization settings are not permitted' using errcode = '42501'; end if;

  p_website_url := pg_catalog.btrim(p_website_url);
  p_address_country := pg_catalog.btrim(p_address_country);
  p_address_state := pg_catalog.btrim(p_address_state);
  p_address_lga := pg_catalog.btrim(p_address_lga);
  p_address_street := pg_catalog.btrim(p_address_street);
  p_address_additional := nullif(pg_catalog.btrim(p_address_additional), '');

  if p_website_url is null or p_website_url !~* '^https?://[^[:space:]/]+\.[^[:space:]]+$'
    or pg_catalog.char_length(p_website_url) > 2048 then
    raise exception 'organization website is invalid';
  end if;
  if p_address_country is distinct from 'Nigeria' then
    raise exception 'organization country is invalid';
  end if;
  if p_address_state is null or pg_catalog.char_length(p_address_state) not between 2 and 80 then
    raise exception 'organization state is invalid';
  end if;
  if p_address_lga is null or pg_catalog.char_length(p_address_lga) not between 2 and 100 then
    raise exception 'organization LGA is invalid';
  end if;
  if p_address_street is null or pg_catalog.char_length(p_address_street) not between 3 and 160 then
    raise exception 'organization street is invalid';
  end if;
  if p_address_additional is not null and pg_catalog.char_length(p_address_additional) > 160 then
    raise exception 'organization additional address is invalid';
  end if;
  if not private.is_valid_organization_logo_url(p_logo_url, actor.organization_id) then
    raise exception 'organization logo URL is invalid';
  end if;

  formatted_address := pg_catalog.concat_ws(
    ', ', p_address_street, p_address_additional,
    p_address_lga || ' LGA', p_address_state, p_address_country
  );

  update public.organizations
  set website_url = p_website_url,
      logo_url = p_logo_url,
      physical_address = formatted_address,
      address_country = p_address_country,
      address_state = p_address_state,
      address_lga = p_address_lga,
      address_street = p_address_street,
      address_additional = p_address_additional
  where id = actor.organization_id;

  perform private.write_audit_event(
    actor.organization_id, 'organization.settings_updated', 'organizations',
    actor.organization_id, 'authenticated_user', actor.id,
    jsonb_build_object('physical_address_complete', true, 'structured_address', true)
  );
  return true;
end;
$$;

revoke all on function public.update_organization_settings_v3(text, text, text, text, text, text, text)
  from public, anon, service_role;
grant execute on function public.update_organization_settings_v3(text, text, text, text, text, text, text)
  to authenticated;

comment on column public.organizations.address_lga is
  'Local Government Area for the structured Nigerian organization address.';
comment on function public.update_organization_settings_v3(text, text, text, text, text, text, text) is
  'Atomically validates and updates organization branding plus a structured Nigerian address.';

commit;
