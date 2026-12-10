-- Supabase can return configured test phones without a leading plus while the
-- profile intentionally stores E.164. Compare canonical values so the same
-- verified phone cannot block administrator organization onboarding.

create or replace function private.require_verified_admin_identity()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.created_by_user_id = (select auth.uid()) and not exists (
    select 1
    from auth.users auth_user
    join public.user_profiles profile on profile.user_id = auth_user.id
    where auth_user.id = new.created_by_user_id
      and auth_user.email_confirmed_at is not null
      and auth_user.phone_confirmed_at is not null
      and profile.phone_verified_at is not null
      and profile.verified_phone_e164 = case
        when auth_user.phone ~ '^[+][1-9][0-9]{7,14}$' then auth_user.phone
        when auth_user.phone ~ '^[1-9][0-9]{7,14}$' then '+' || auth_user.phone
        else null
      end
      and char_length(btrim(profile.full_name)) between 2 and 160
  ) then
    raise exception 'verified administrator name, email, and contact phone are required'
      using errcode = '42501';
  end if;

  return new;
end;
$$;

revoke all on function private.require_verified_admin_identity()
from public, anon, authenticated, service_role;

comment on function private.require_verified_admin_identity() is
  'Requires a confirmed administrator email and phone, comparing the Auth phone to the canonical E.164 profile phone.';
