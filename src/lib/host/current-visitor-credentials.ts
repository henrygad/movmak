import "server-only";

import { cookies } from "next/headers";
import { createServiceClient } from "@/lib/supabase/service";
import { hashHostCode, hashInvitationToken } from "@/lib/host/credentials";
import {
  hostCodeCookieName, unsealVisitorCredential, visitorCredentialBelongsTo,
  visitorInvitationCookieName,
} from "@/lib/host/visitor-credential-cookie";
import type { DatabaseWithPendingOnboarding } from "@/types/pending-database.types";

export type HostCodeState = { error: string | null; hostCode: string | null; expiresAt: string | null; purpose: string | null };
export type VisitorInvitationState = { error: string | null; invitationPath: string | null; expiresAt: string | null; purpose: string | null; maxCompanionCount: number | null };
export const emptyHostCodeState: HostCodeState = { error: null, hostCode: null, expiresAt: null, purpose: null };
export const emptyVisitorInvitationState: VisitorInvitationState = { error: null, invitationPath: null, expiresAt: null, purpose: null, maxCompanionCount: null };

type Identity = { userId: string; membershipId: string; organizationId: string };

export async function readCurrentHostCode(identity: Identity, serverSecret: string): Promise<HostCodeState | null> {
  const raw = (await cookies()).get(hostCodeCookieName)?.value;
  if (!raw) return null;
  const stored = unsealVisitorCredential(raw, serverSecret);
  if (!stored || stored.kind !== "code" || !visitorCredentialBelongsTo(stored, identity)) return null;
  const { data, error } = await createServiceClient<DatabaseWithPendingOnboarding>().from("host_verification_codes")
    .select("expires_at, purpose").eq("organization_id", identity.organizationId).eq("host_membership_id", identity.membershipId)
    .eq("code_hash", hashHostCode(stored.value, serverSecret)).is("revoked_at", null).gt("expires_at", new Date().toISOString()).maybeSingle();
  if (error) throw new Error("Unable to verify the current resident code.");
  if (!data || data.expires_at !== stored.expiresAt || data.purpose !== stored.purpose) return null;
  return { error: null, hostCode: stored.value, expiresAt: stored.expiresAt, purpose: stored.purpose };
}

export async function readCurrentVisitorInvitation(identity: Identity, serverSecret: string): Promise<VisitorInvitationState | null> {
  const raw = (await cookies()).get(visitorInvitationCookieName)?.value;
  if (!raw) return null;
  const stored = unsealVisitorCredential(raw, serverSecret);
  if (!stored || stored.kind !== "link" || !visitorCredentialBelongsTo(stored, identity)) return null;
  const { data, error } = await createServiceClient<DatabaseWithPendingOnboarding>().from("invitation_credentials")
    .select("expires_at, purpose, max_companion_count").eq("organization_id", identity.organizationId)
    .eq("host_membership_id", identity.membershipId).eq("token_hash", hashInvitationToken(stored.value))
    .is("consumed_at", null).is("revoked_at", null).gt("expires_at", new Date().toISOString()).maybeSingle();
  if (error) throw new Error("Unable to verify the current invitation link.");
  if (!data || data.expires_at !== stored.expiresAt || data.purpose !== stored.purpose
    || data.max_companion_count !== stored.maxCompanionCount) return null;
  return { error: null, invitationPath: `/visit/register?token=${encodeURIComponent(stored.value)}`,
    expiresAt: stored.expiresAt, purpose: stored.purpose, maxCompanionCount: data.max_companion_count };
}
