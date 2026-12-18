begin;

drop function public.list_pending_host_location_verifications();

create function public.list_pending_host_location_verifications()
returns table (
  verification_target_id uuid,
  verification_target_type text,
  host_user_id uuid,
  full_name text,
  phone text,
  contact_email text,
  address text,
  occupancy_type text,
  property_status text,
  area_zone text,
  house_number text,
  flat_unit text,
  profile_photo_path text,
  requested_at timestamptz,
  location_verified_at timestamptz,
  location_verified_by_name text
)
language sql stable security definer set search_path = '' as $$
  with actor as (
    select organization_id
    from public.organization_memberships
    where user_id = (select auth.uid()) and role = 'security' and status = 'active'
  ), targets as (
    select request.id, 'request'::text as target_type, request.user_id,
      request.organization_id, request.created_at, request.location_verified_at,
      request.location_verified_by_membership_id
    from private.organization_membership_requests request
    join actor using (organization_id)
    where request.status = 'pending' and request.requested_role = 'host'
    union all
    select membership.id, 'membership'::text, membership.user_id,
      membership.organization_id, membership.created_at, membership.location_verified_at,
      membership.location_verified_by_membership_id
    from public.organization_memberships membership
    join actor using (organization_id)
    where membership.role = 'host' and membership.location_verified_at is null
      and (membership.status = 'active' or (
        membership.status = 'suspended' and membership.profile_reapproval_required_at is not null
      ))
  )
  select target.id, target.target_type, target.user_id, profile.full_name, profile.phone,
    profile.contact_email, profile.address, profile.occupancy_type, profile.property_status,
    profile.area_zone, profile.house_number, profile.flat_unit, profile.profile_photo_path,
    target.created_at, target.location_verified_at, verifier_profile.full_name
  from targets target
  left join public.user_profiles profile on profile.user_id = target.user_id
  left join public.organization_memberships verifier
    on verifier.id = target.location_verified_by_membership_id
    and verifier.organization_id = target.organization_id
  left join public.user_profiles verifier_profile on verifier_profile.user_id = verifier.user_id
  order by target.created_at;
$$;

revoke all on function public.list_pending_host_location_verifications()
  from public, anon, service_role;
grant execute on function public.list_pending_host_location_verifications()
  to authenticated;

create or replace function public.check_out_visit_v3(p_visit_id uuid, p_gate_id uuid)
returns table (checked_out_visit_id uuid, checked_out_visit_reference text)
language plpgsql security definer set search_path = '' as $$
declare actor record; target record; result record;
begin
  select membership.id, membership.organization_id into actor
  from public.organization_memberships membership
  where membership.user_id = (select auth.uid())
    and membership.role = 'security' and membership.status = 'active';
  if not found then raise exception 'gate operation is not permitted' using errcode = '42501'; end if;
  if p_gate_id is null or not exists (
    select 1 from public.organization_gates gate
    where gate.id = p_gate_id and gate.organization_id = actor.organization_id and gate.is_active
  ) then raise exception 'select an active organization gate'; end if;

  select id, authorization_source into target from public.visits
  where id = p_visit_id and organization_id = actor.organization_id and status = 'inside'
  for update;
  if not found then raise exception 'visit is not available for checkout'; end if;
  if target.authorization_source in ('public_link', 'resident_direct') then
    raise exception 'this visitor must check out with their QR pass';
  end if;

  select * into result from public.check_out_visit_v2(p_visit_id);
  update public.visits set check_out_gate_id = p_gate_id
  where id = result.checked_out_visit_id and organization_id = actor.organization_id;
  perform private.write_audit_event(
    actor.organization_id, 'visit.exit_gate_recorded', 'visits', result.checked_out_visit_id,
    'authenticated_user', actor.id, jsonb_build_object('gate_id', p_gate_id)
  );
  return query select result.checked_out_visit_id, result.checked_out_visit_reference;
end;
$$;

create function public.check_out_visit_by_qr(p_qr_token_hash bytea, p_gate_id uuid)
returns table (checked_out_visit_id uuid, checked_out_visit_reference text)
language plpgsql security definer set search_path = '' as $$
declare actor record; target record; result record;
begin
  select membership.id, membership.organization_id into actor
  from public.organization_memberships membership
  where membership.user_id = (select auth.uid())
    and membership.role = 'security' and membership.status = 'active';
  if not found then raise exception 'gate operation is not permitted' using errcode = '42501'; end if;
  if p_qr_token_hash is null or octet_length(p_qr_token_hash) <> 32 then
    raise exception 'visitor QR is invalid or unavailable';
  end if;
  if p_gate_id is null or not exists (
    select 1 from public.organization_gates gate
    where gate.id = p_gate_id and gate.organization_id = actor.organization_id and gate.is_active
  ) then raise exception 'select an active organization gate'; end if;

  select visit.id, visit.visit_reference, visit.host_membership_id
  into target
  from public.visit_qr_credentials credential
  join public.visits visit on visit.id = credential.visit_id
    and visit.organization_id = credential.organization_id
  where credential.token_hash = p_qr_token_hash
    and credential.organization_id = actor.organization_id
    and credential.revoked_at is null
    and (credential.expires_at is null or credential.expires_at > clock_timestamp())
    and visit.status = 'inside'
  for update of visit;
  if not found then raise exception 'visitor QR is invalid, expired, or unavailable'; end if;

  select * into result from public.check_out_visit_v2(target.id);
  update public.visits set check_out_gate_id = p_gate_id
  where id = target.id and organization_id = actor.organization_id;
  perform private.write_audit_event(
    actor.organization_id, 'visit.exit_gate_recorded', 'visits', target.id,
    'authenticated_user', actor.id, jsonb_build_object('gate_id', p_gate_id, 'method', 'qr')
  );
  insert into public.resident_notifications(organization_id, resident_membership_id, visit_id, event_type, message)
  values(actor.organization_id, target.host_membership_id, target.id, 'checked_out',
    target.visit_reference || ' was checked out.')
  on conflict do nothing;
  return query select result.checked_out_visit_id, result.checked_out_visit_reference;
end;
$$;

revoke all on function public.check_out_visit_v3(uuid, uuid)
  from public, anon, authenticated, service_role;
grant execute on function public.check_out_visit_v3(uuid, uuid)
  to authenticated;

revoke all on function public.check_out_visit_by_qr(bytea, uuid) from public, anon, authenticated, service_role;
grant execute on function public.check_out_visit_by_qr(bytea, uuid) to authenticated;

commit;
