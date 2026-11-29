-- Administrators manage reviewed access restrictions. Security receives only
-- a possible-match warning through the existing QR preview function.

create function public.list_access_restrictions()
returns table (
  restriction_id uuid, full_name text, normalized_phone text,
  reason_category text, confidential_note text, restriction_status text,
  starts_at timestamptz, expires_at timestamptz, created_at timestamptz,
  created_by_name text, approved_by_name text
)
language sql stable security definer set search_path = '' as $$
  with actor as (
    select organization_id from public.organization_memberships
    where user_id = (select auth.uid()) and role = 'admin' and status = 'active'
  )
  select restriction.id, restriction.full_name, restriction.normalized_phone,
    restriction.reason_category, restriction.confidential_note, restriction.status,
    restriction.starts_at, restriction.expires_at, restriction.created_at,
    coalesce(creator_profile.full_name, 'Administrator'),
    coalesce(approver_profile.full_name, case when restriction.approved_by_membership_id is null then null else 'Administrator' end)
  from private.access_restrictions restriction
  join actor using (organization_id)
  join public.organization_memberships creator on creator.id = restriction.created_by_membership_id
    and creator.organization_id = restriction.organization_id
  left join public.user_profiles creator_profile on creator_profile.user_id = creator.user_id
  left join public.organization_memberships approver on approver.id = restriction.approved_by_membership_id
    and approver.organization_id = restriction.organization_id
  left join public.user_profiles approver_profile on approver_profile.user_id = approver.user_id
  order by restriction.created_at desc limit 500;
$$;

create function public.create_access_restriction(
  p_full_name text, p_normalized_phone text, p_reason_category text,
  p_confidential_note text, p_expires_at timestamptz default null
)
returns uuid language plpgsql security definer set search_path = '' as $$
declare actor record; created_id uuid;
begin
  select id, organization_id into actor from public.organization_memberships
  where user_id = (select auth.uid()) and role = 'admin' and status = 'active';
  if not found then raise exception 'restriction management is not permitted' using errcode = '42501'; end if;
  p_full_name := btrim(p_full_name); p_normalized_phone := nullif(btrim(p_normalized_phone), '');
  p_confidential_note := nullif(btrim(p_confidential_note), '');
  if char_length(p_full_name) not between 2 and 160 then raise exception 'full name is invalid'; end if;
  if p_normalized_phone is not null and p_normalized_phone !~ '^\+[1-9][0-9]{7,14}$' then raise exception 'phone is invalid'; end if;
  if p_reason_category not in ('security_incident', 'resident_request', 'management_decision', 'other') then raise exception 'reason is invalid'; end if;
  if p_confidential_note is null or char_length(p_confidential_note) not between 10 and 1000 then raise exception 'review note is required'; end if;
  if p_expires_at is not null and p_expires_at <= clock_timestamp() then raise exception 'expiry must be in the future'; end if;
  insert into private.access_restrictions(organization_id, full_name, normalized_phone,
    reason_category, confidential_note, status, expires_at, created_by_membership_id, approved_by_membership_id)
  values(actor.organization_id, p_full_name, p_normalized_phone, p_reason_category,
    p_confidential_note, 'active', p_expires_at, actor.id, actor.id) returning id into created_id;
  perform private.write_audit_event(actor.organization_id, 'access_restriction.created',
    'access_restrictions', created_id, 'authenticated_user', actor.id,
    jsonb_build_object('reason_category', p_reason_category, 'expires_at', p_expires_at,
      'phone_supplied', p_normalized_phone is not null));
  return created_id;
end;
$$;

create function public.update_access_restriction_status(p_restriction_id uuid, p_status text)
returns boolean language plpgsql security definer set search_path = '' as $$
declare actor record; previous_status text;
begin
  select id, organization_id into actor from public.organization_memberships
  where user_id = (select auth.uid()) and role = 'admin' and status = 'active';
  if not found then raise exception 'restriction management is not permitted' using errcode = '42501'; end if;
  if p_status not in ('active', 'under_review', 'cleared') then raise exception 'status is invalid'; end if;
  select status into previous_status from private.access_restrictions
  where id = p_restriction_id and organization_id = actor.organization_id for update;
  if not found then raise exception 'restriction is unavailable'; end if;
  update private.access_restrictions set status = p_status,
    approved_by_membership_id = case when p_status = 'active' then actor.id else approved_by_membership_id end,
    updated_at = clock_timestamp() where id = p_restriction_id;
  perform private.write_audit_event(actor.organization_id, 'access_restriction.status_changed',
    'access_restrictions', p_restriction_id, 'authenticated_user', actor.id,
    jsonb_build_object('previous_status', previous_status, 'status', p_status));
  return true;
end;
$$;

revoke all on function public.list_access_restrictions() from public, anon, authenticated, service_role;
revoke all on function public.create_access_restriction(text, text, text, text, timestamptz) from public, anon, authenticated, service_role;
revoke all on function public.update_access_restriction_status(uuid, text) from public, anon, authenticated, service_role;
grant execute on function public.list_access_restrictions() to authenticated;
grant execute on function public.create_access_restriction(text, text, text, text, timestamptz) to authenticated;
grant execute on function public.update_access_restriction_status(uuid, text) to authenticated;
