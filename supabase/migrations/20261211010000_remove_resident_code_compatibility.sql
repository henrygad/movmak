-- The QR-only frontend is deployed. Remove the temporary overloads that
-- accepted the retired resident code hash and disable code-based preview at
-- the schema level. Historical attempt records remain intact for audit use.

drop function public.issue_resident_access_credential(bytea, bytea);
drop function public.check_my_resident_access_credential(bytea, bytea);
drop function public.preview_resident_access_by_code(bytea);

comment on column private.resident_access_credentials.code_hash is
  'Legacy resident gate-code hash retained only on historical credentials; QR-only credentials store null.';

comment on table private.resident_access_code_attempts is
  'Immutable historical audit records from the retired resident gate-code flow; no new attempts are accepted.';
