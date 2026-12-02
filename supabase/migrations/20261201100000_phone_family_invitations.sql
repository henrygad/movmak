alter table private.family_invitations
  add column if not exists phone_e164 text;

alter table private.family_invitations
  alter column email drop not null;

alter table private.family_invitations
  add constraint family_invitations_phone_e164_format
  check (phone_e164 is null or phone_e164 ~ '^\+[1-9][0-9]{7,14}$') not valid;

alter table private.family_invitations
  validate constraint family_invitations_phone_e164_format;

alter table private.family_invitations
  add constraint family_invitations_contact_required
  check (email is not null or phone_e164 is not null) not valid;

alter table private.family_invitations
  validate constraint family_invitations_contact_required;

create unique index if not exists family_invitations_one_live_phone
  on private.family_invitations(household_id, phone_e164)
  where phone_e164 is not null and revoked_at is null and accepted_at is null;

create function public.create_family_phone_invitation(
  p_full_name text,
  p_phone_e164 text,
  p_token_hash bytea,
  p_expires_at timestamptz
)
returns table (invitation_id uuid, household_id uuid)
language plpgsql security definer set search_path = '' as $$
declare actor record; household record; created_id uuid;
begin
  select membership.id, membership.organization_id, membership.user_id into actor
  from public.organization_memberships membership
  join public.user_profiles profile on profile.user_id = membership.user_id
  where membership.user_id = (select auth.uid()) and membership.role = 'host'
    and membership.status = 'active' and profile.phone_verified_at is not null;
  if not found then raise exception 'family invitation is not permitted' using errcode = '42501'; end if;

  select h.* into household from public.residential_households h
  where h.primary_membership_id = actor.id and h.organization_id = actor.organization_id and h.status = 'active';
  if not found then raise exception 'an active primary household is required'; end if;

  p_full_name := btrim(p_full_name);
  p_phone_e164 := btrim(p_phone_e164);
  if char_length(p_full_name) not between 2 and 160 or p_phone_e164 !~ '^\+[1-9][0-9]{7,14}$' then
    raise exception 'family invitation details are invalid';
  end if;
  if p_token_hash is null or octet_length(p_token_hash) <> 32 then raise exception 'family invitation credential is invalid'; end if;
  if p_expires_at <= clock_timestamp() or p_expires_at > clock_timestamp() + interval '14 days' then raise exception 'family invitation expiry is invalid'; end if;

  if exists (
    select 1 from public.organization_memberships membership
    join auth.users account on account.id = membership.user_id
    where membership.organization_id = actor.organization_id
      and account.phone = p_phone_e164
      and membership.status <> 'revoked'
  ) then raise exception 'this person already belongs to the organization'; end if;

  insert into private.family_invitations(
    organization_id, household_id, invited_by_membership_id, full_name,
    email, phone_e164, token_hash, expires_at, delivery_status
  ) values (
    actor.organization_id, household.id, actor.id, p_full_name,
    null, p_phone_e164, p_token_hash, p_expires_at, 'created'
  ) returning id into created_id;

  perform private.write_audit_event(
    actor.organization_id, 'family.invitation_created', 'family_invitations',
    created_id, 'authenticated_user', actor.id,
    jsonb_build_object('household_id', household.id, 'delivery', 'resident_shared_link')
  );
  return query select created_id, household.id;
end;
$$;

create function public.list_my_family_invitations_v2()
returns table (
  invitation_id uuid,
  full_name text,
  phone_e164 text,
  legacy_email text,
  status text,
  expires_at timestamptz,
  created_at timestamptz
)
language sql stable security definer set search_path = '' as $$
  select invitation.id, invitation.full_name, invitation.phone_e164, invitation.email,
    case when invitation.accepted_at is not null then 'accepted'
      when invitation.revoked_at is not null then 'revoked'
      when invitation.expires_at <= statement_timestamp() then 'expired'
      else invitation.delivery_status end,
    invitation.expires_at, invitation.created_at
  from private.family_invitations invitation
  join public.organization_memberships actor on actor.id = invitation.invited_by_membership_id
  where actor.user_id = (select auth.uid()) and actor.status = 'active'
  order by invitation.created_at desc limit 100;
$$;

create or replace function public.accept_family_invitation(p_token_hash bytea)
returns uuid language plpgsql security definer set search_path = '' as $$
declare actor_user record; invitation record; household record; membership_id uuid;
begin
  select id, lower(email) as email, email_confirmed_at, phone, phone_confirmed_at
  into actor_user from auth.users where id = (select auth.uid());
  if not found or actor_user.phone_confirmed_at is null or actor_user.phone is null then
    raise exception 'a verified phone is required' using errcode = '42501';
  end if;

  select * into invitation from private.family_invitations where token_hash = p_token_hash for update;
  if not found or invitation.revoked_at is not null or invitation.accepted_at is not null or invitation.expires_at <= clock_timestamp() then
    raise exception 'family invitation is invalid or unavailable';
  end if;

  if invitation.phone_e164 is not null then
    if actor_user.phone <> invitation.phone_e164 then
      raise exception 'sign in with the invited phone number' using errcode = '42501';
    end if;
  elsif actor_user.email is null or actor_user.email_confirmed_at is null or actor_user.email <> invitation.email then
    raise exception 'sign in with the invited email address' using errcode = '42501';
  end if;

  if exists(select 1 from public.organization_memberships where user_id = actor_user.id) then
    raise exception 'this account already has an organization membership';
  end if;

  select * into household from public.residential_households
  where id = invitation.household_id and organization_id = invitation.organization_id and status = 'active' for update;
  if not found or not exists(select 1 from public.organization_memberships where id = household.primary_membership_id and status = 'active') then
    raise exception 'the primary household is not eligible';
  end if;

  update public.user_profiles set
    full_name = invitation.full_name, phone = actor_user.phone,
    verified_phone_e164 = actor_user.phone, phone_verified_at = actor_user.phone_confirmed_at,
    resident_status = 'household_member', property_status = household.property_status,
    area_zone = household.area_zone, house_number = household.house_number,
    flat_unit = household.flat_unit,
    address = concat_ws(', ', household.house_number, household.flat_unit, household.area_zone),
    occupancy_type = household.property_status
  where user_id = actor_user.id;

  insert into public.organization_memberships(
    organization_id, user_id, role, status, created_by_user_id,
    approved_at, approved_by_membership_id
  ) values (
    invitation.organization_id, actor_user.id, 'host', 'active',
    (select user_id from public.organization_memberships where id = household.primary_membership_id),
    clock_timestamp(), household.primary_membership_id
  ) returning id into membership_id;

  insert into public.residential_household_members(organization_id, household_id, membership_id, member_kind)
  values(invitation.organization_id, household.id, membership_id, 'member');

  update private.family_invitations set
    accepted_at = clock_timestamp(), accepted_by_membership_id = membership_id,
    delivery_status = 'accepted'
  where id = invitation.id;

  perform private.write_audit_event(
    invitation.organization_id, 'family.invitation_accepted', 'family_invitations',
    invitation.id, 'authenticated_user', membership_id,
    jsonb_build_object('household_id', household.id)
  );
  return membership_id;
end;
$$;

revoke all on function public.create_family_phone_invitation(text, text, bytea, timestamptz) from public, anon, service_role;
grant execute on function public.create_family_phone_invitation(text, text, bytea, timestamptz) to authenticated;
revoke all on function public.list_my_family_invitations_v2() from public, anon, service_role;
grant execute on function public.list_my_family_invitations_v2() to authenticated;

