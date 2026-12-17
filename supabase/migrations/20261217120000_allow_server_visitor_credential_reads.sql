-- Declare the read permissions used by the server-side visitor and pass flows.
-- Fresh projects can omit the old automatic service_role table grants.
grant select (id, name, logo_url)
  on table public.organizations to service_role;
grant select (id, organization_id, user_id, role, status)
  on table public.organization_memberships to service_role;
grant select (user_id, full_name)
  on table public.user_profiles to service_role;
grant select (id, organization_id, visit_reference, status, invitation_credential_id)
  on table public.visits to service_role;
grant select (visit_id, expires_at, token_hash, revoked_at)
  on table public.visit_qr_credentials to service_role;
grant select (
  id, organization_id, host_membership_id, token_hash, purpose,
  max_companion_count, expires_at, valid_from, consumed_at, revoked_at
) on table public.invitation_credentials to service_role;
grant select (organization_id, host_membership_id, expires_at, purpose, code_hash, revoked_at)
  on table public.host_verification_codes to service_role;
