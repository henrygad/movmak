begin;

create or replace function private.is_valid_organization_logo_url(
  p_logo_url text,
  p_organization_id uuid
)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select p_logo_url is null or (
    pg_catalog.char_length(p_logo_url) <= 2048
    and p_logo_url ~ (
      '^https://[^[:space:]]+/storage/v1/object/public/organization-logos/'
      || p_organization_id::text
      || '/logo(\.(png|jpg|webp))?(\?v=[0-9]+)?$'
    )
  );
$$;

revoke all on function private.is_valid_organization_logo_url(text, uuid)
  from public, anon, authenticated, service_role;

create or replace function public.update_organization_settings(
  p_website_url text,
  p_logo_url text
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare actor_organization_id uuid;
begin
  select organization_id into actor_organization_id
  from public.organization_memberships
  where user_id = (select auth.uid()) and role = 'admin' and status = 'active';
  if not found then raise exception 'organization settings are not permitted' using errcode = '42501'; end if;

  p_website_url := pg_catalog.btrim(p_website_url);
  if p_website_url is null or p_website_url !~* '^https?://[^[:space:]/]+\.[^[:space:]]+$'
    or pg_catalog.char_length(p_website_url) > 2048 then
    raise exception 'organization website is invalid';
  end if;
  if not private.is_valid_organization_logo_url(p_logo_url, actor_organization_id) then
    raise exception 'organization logo URL is invalid';
  end if;

  update public.organizations
  set website_url = p_website_url, logo_url = p_logo_url
  where id = actor_organization_id;
  return true;
end;
$$;

create or replace function public.update_organization_settings_v2(
  p_website_url text,
  p_logo_url text,
  p_physical_address text
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare actor record;
begin
  select id, organization_id into actor from public.organization_memberships
  where user_id = (select auth.uid()) and role = 'admin' and status = 'active';
  if not found then raise exception 'organization settings are not permitted' using errcode = '42501'; end if;

  p_website_url := pg_catalog.btrim(p_website_url);
  p_physical_address := pg_catalog.btrim(p_physical_address);
  if p_website_url is null or p_website_url !~* '^https?://[^[:space:]/]+\.[^[:space:]]+$'
    or pg_catalog.char_length(p_website_url) > 2048 then raise exception 'organization website is invalid'; end if;
  if p_physical_address is null or pg_catalog.char_length(p_physical_address) not between 5 and 500 then
    raise exception 'organization physical address is invalid';
  end if;
  if not private.is_valid_organization_logo_url(p_logo_url, actor.organization_id) then
    raise exception 'organization logo URL is invalid';
  end if;

  update public.organizations
  set website_url = p_website_url, logo_url = p_logo_url, physical_address = p_physical_address
  where id = actor.organization_id;
  perform private.write_audit_event(
    actor.organization_id, 'organization.settings_updated', 'organizations',
    actor.organization_id, 'authenticated_user', actor.id,
    jsonb_build_object('physical_address_complete', true)
  );
  return true;
end;
$$;

revoke all on function public.update_organization_settings(text, text)
  from public, anon, service_role;
grant execute on function public.update_organization_settings(text, text) to authenticated;
revoke all on function public.update_organization_settings_v2(text, text, text)
  from public, anon, service_role;
grant execute on function public.update_organization_settings_v2(text, text, text) to authenticated;

comment on function private.is_valid_organization_logo_url(text, uuid) is
  'Accepts legacy and versioned public organization logo URLs only inside the organization-owned storage folder.';

commit;
