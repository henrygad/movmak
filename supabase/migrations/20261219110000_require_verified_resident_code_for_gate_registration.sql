begin;

create or replace function public.register_gate_visit_idempotent_v4(
  p_host_membership_id uuid, p_full_name text, p_phone text,
  p_phone_not_provided boolean, p_purpose text, p_group_size smallint,
  p_host_code_attempt_id bigint, p_idempotency_key_hash bytea,
  p_input_fingerprint bytea, p_arrival_mode text, p_gate_id uuid
)
returns table(registered_visit_id uuid, registered_visit_reference text, replayed boolean)
language plpgsql security definer set search_path = '' as $$
declare actor record; trusted_purpose text; result record;
begin
  select id, organization_id into actor from public.organization_memberships
  where user_id = (select auth.uid()) and role = 'security' and status = 'active';
  if not found then raise exception 'gate operation is not permitted' using errcode = '42501'; end if;
  if p_host_code_attempt_id is null then
    raise exception 'a verified resident code is required for gate registration';
  end if;

  select code.purpose into trusted_purpose
  from public.host_code_attempts attempt
  join public.host_verification_codes code on code.id = attempt.matched_code_id
    and code.organization_id = attempt.organization_id
  where attempt.id = p_host_code_attempt_id and attempt.organization_id = actor.organization_id
    and attempt.attempted_by_membership_id = actor.id and attempt.succeeded
    and code.host_membership_id = p_host_membership_id and code.purpose is not null
    and code.valid_from <= clock_timestamp()
    and code.expires_at > clock_timestamp()
    and code.revoked_at is null;
  if not found or trusted_purpose is distinct from btrim(p_purpose) then
    raise exception 'resident-selected visit reason is invalid or unavailable';
  end if;

  select * into result from public.register_gate_visit_idempotent_v3(
    p_host_membership_id, p_full_name, p_phone, p_phone_not_provided,
    p_purpose, p_group_size, p_host_code_attempt_id, p_idempotency_key_hash,
    p_input_fingerprint, p_arrival_mode, p_gate_id
  );
  return query select result.registered_visit_id, result.registered_visit_reference, result.replayed;
end;
$$;

-- Older authenticated RPCs accepted a null host-code attempt and could bypass
-- the required verification flow. The v4 RPC remains the sole public path.
revoke execute on function public.register_gate_visit(uuid, text, text, boolean, text, smallint, bigint) from authenticated;
revoke execute on function public.register_gate_visit_idempotent(uuid, text, text, boolean, text, smallint, bigint, bytea, bytea) from authenticated;
revoke execute on function public.register_gate_visit_idempotent_v2(uuid, text, text, boolean, text, smallint, bigint, bytea, bytea, text) from authenticated;
revoke execute on function public.register_gate_visit_idempotent_v3(uuid, text, text, boolean, text, smallint, bigint, bytea, bytea, text, uuid) from authenticated;

grant execute on function public.register_gate_visit_idempotent_v4(uuid, text, text, boolean, text, smallint, bigint, bytea, bytea, text, uuid) to authenticated;

commit;
