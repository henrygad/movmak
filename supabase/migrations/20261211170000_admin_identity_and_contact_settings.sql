begin;

create function public.update_organization_settings_v4(
  p_name text,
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
begin
  select id, organization_id into actor
  from public.organization_memberships
  where user_id = (select auth.uid()) and role = 'admin' and status = 'active';
  if not found then raise exception 'organization settings are not permitted' using errcode = '42501'; end if;

  p_name := pg_catalog.btrim(p_name);
  if p_name is null or pg_catalog.char_length(p_name) not between 2 and 160 then
    raise exception 'organization name is invalid';
  end if;

  perform public.update_organization_settings_v3(
    p_website_url, p_logo_url, p_address_country, p_address_state,
    p_address_lga, p_address_street, p_address_additional
  );

  update public.organizations set name = p_name where id = actor.organization_id;
  perform private.write_audit_event(
    actor.organization_id, 'organization.name_updated', 'organizations',
    actor.organization_id, 'authenticated_user', actor.id,
    jsonb_build_object('name_changed', true)
  );
  return true;
end;
$$;

create function public.update_my_admin_contact_details(
  p_contact_email text,
  p_contact_phone text
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  actor record;
begin
  select id, organization_id, user_id into actor
  from public.organization_memberships
  where user_id = (select auth.uid()) and role = 'admin' and status = 'active';
  if not found then raise exception 'administrator contact update is not permitted' using errcode = '42501'; end if;

  p_contact_email := nullif(pg_catalog.lower(pg_catalog.btrim(p_contact_email)), '');
  p_contact_phone := pg_catalog.btrim(p_contact_phone);
  if p_contact_email is not null and (
    pg_catalog.char_length(p_contact_email) > 320
    or p_contact_email !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$'
  ) then raise exception 'contact email is invalid'; end if;
  if p_contact_phone is null or p_contact_phone !~ '^\+[1-9][0-9]{7,14}$' then
    raise exception 'contact phone is invalid';
  end if;

  update public.user_profiles
  set contact_email = p_contact_email, phone = p_contact_phone
  where user_id = actor.user_id;
  if not found then raise exception 'administrator profile is unavailable'; end if;

  perform private.write_audit_event(
    actor.organization_id, 'administrator.contact_updated', 'user_profiles',
    actor.user_id, 'authenticated_user', actor.id,
    jsonb_build_object('contact_email_present', p_contact_email is not null, 'contact_phone_present', true)
  );
  return true;
end;
$$;

revoke all on function public.update_organization_settings_v4(text, text, text, text, text, text, text, text)
  from public, anon, service_role;
revoke all on function public.update_my_admin_contact_details(text, text)
  from public, anon, service_role;
grant execute on function public.update_organization_settings_v4(text, text, text, text, text, text, text, text)
  to authenticated;
grant execute on function public.update_my_admin_contact_details(text, text)
  to authenticated;

comment on function public.update_organization_settings_v4(text, text, text, text, text, text, text, text) is
  'Atomically updates the administrator-managed organization name, branding, website and structured address.';
comment on function public.update_my_admin_contact_details(text, text) is
  'Updates non-authentication administrator contact details without changing Auth email or phone.';

commit;
