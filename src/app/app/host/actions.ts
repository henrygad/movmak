"use server";

import { requireActiveMembership } from "@/lib/auth/dal";
import { createHostCodeCredential, createHostCredentials, createVisitorInvitationCredential } from "@/lib/host/credentials";
import { hostCredentialCookieName, sealHostCredentials } from "@/lib/host/credential-cookie";
import { emptyHostCredentialState, readCurrentHostCredentials, type HostCredentialState } from "@/lib/host/current-credentials";
import { createClient } from "@/lib/supabase/server";
import type { DatabaseWithPendingOnboarding } from "@/types/pending-database.types";
import { cookies } from "next/headers";
import {
  emptyHostCodeState, emptyVisitorInvitationState, readCurrentHostCode, readCurrentVisitorInvitation,
  type HostCodeState, type VisitorInvitationState,
} from "@/lib/host/current-visitor-credentials";
import { hostCodeCookieName, sealVisitorCredential, visitorInvitationCookieName } from "@/lib/host/visitor-credential-cookie";

export type { HostCredentialState } from "@/lib/host/current-credentials";

function validPurpose(purpose: string) {
  return purpose.trim().length >= 2 && purpose.trim().length <= 500;
}

export async function getResidentHostCode(refresh = false, purpose = ""): Promise<HostCodeState> {
  const context = await requireActiveMembership(["host"]);
  const serverSecret = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!serverSecret) return { ...emptyHostCodeState, error: "Code generation is not configured." };
  const identity = { userId: context.user.id, membershipId: context.membership.id, organizationId: context.organization.id };
  try {
    const current = await readCurrentHostCode(identity, serverSecret);
    if (current && !refresh) return current;
    if (!validPurpose(purpose)) return { ...(current ?? emptyHostCodeState), error: "Choose the reason for the visit first." };
    const credential = createHostCodeCredential(serverSecret);
    const { data, error } = await (await createClient<DatabaseWithPendingOnboarding>()).rpc("issue_resident_host_code", {
      p_code_hash: credential.hostCodeHash, p_purpose: purpose.trim(),
    });
    const issued = data?.[0];
    if (error || !issued) return { ...(current ?? emptyHostCodeState), error: error?.message.includes("rate limited") ? "Too many replacements. Wait a minute and try again." : "The four-digit pass could not be created." };
    (await cookies()).set(hostCodeCookieName, sealVisitorCredential({ ...identity, kind: "code", value: credential.hostCode,
      expiresAt: issued.host_code_expires_at, purpose: purpose.trim() }, serverSecret), {
      httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/app",
      maxAge: Math.max(1, Math.min(300, Math.floor((Date.parse(issued.host_code_expires_at) - Date.now()) / 1000))),
    });
    return { error: null, hostCode: credential.hostCode, expiresAt: issued.host_code_expires_at, purpose: purpose.trim() };
  } catch {
    return { ...emptyHostCodeState, error: "The four-digit pass is temporarily unavailable." };
  }
}

export async function getResidentInvitationLink(refresh = false, purpose = ""): Promise<VisitorInvitationState> {
  const context = await requireActiveMembership(["host"]);
  const serverSecret = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!serverSecret) return { ...emptyVisitorInvitationState, error: "Invitation generation is not configured." };
  const identity = { userId: context.user.id, membershipId: context.membership.id, organizationId: context.organization.id };
  try {
    const current = await readCurrentVisitorInvitation(identity, serverSecret);
    if (current && !refresh) return current;
    if (!validPurpose(purpose)) return { ...(current ?? emptyVisitorInvitationState), error: "Choose the reason for the visit first." };
    const credential = createVisitorInvitationCredential();
    const { data, error } = await (await createClient<DatabaseWithPendingOnboarding>()).rpc("issue_resident_invitation_link", {
      p_invitation_token_hash: credential.invitationTokenHash, p_purpose: purpose.trim(),
    });
    const issued = data?.[0];
    if (error || !issued) return { ...(current ?? emptyVisitorInvitationState), error: error?.message.includes("rate limited") ? "Too many replacements. Wait a minute and try again." : "The invitation link could not be created." };
    (await cookies()).set(visitorInvitationCookieName, sealVisitorCredential({ ...identity, kind: "link", value: credential.invitationToken,
      expiresAt: issued.invitation_expires_at, purpose: purpose.trim(), maxCompanionCount: issued.max_companion_count }, serverSecret), {
      httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/app",
      maxAge: Math.max(1, Math.min(300, Math.floor((Date.parse(issued.invitation_expires_at) - Date.now()) / 1000))),
    });
    return { error: null, invitationPath: `/visit/register?token=${encodeURIComponent(credential.invitationToken)}`,
      expiresAt: issued.invitation_expires_at, purpose: purpose.trim(), maxCompanionCount: issued.max_companion_count };
  } catch {
    return { ...emptyVisitorInvitationState, error: "The invitation link is temporarily unavailable." };
  }
}

export async function getHostCredentials(refresh = false, purpose = "", maxCompanionCount = 0): Promise<HostCredentialState> {
  const context = await requireActiveMembership(["host"]);

  const serverSecret = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!serverSecret) {
    return { ...emptyHostCredentialState, error: "Credential generation is not configured." };
  }

  try {
    const identity = { userId: context.user.id, membershipId: context.membership.id, organizationId: context.organization.id };
    const current = await readCurrentHostCredentials(identity, serverSecret);
    if (current && !refresh) return current;
    if (purpose.trim().length < 2 || purpose.trim().length > 500
      || !Number.isInteger(maxCompanionCount) || maxCompanionCount < 0 || maxCompanionCount > 99) {
      return { ...(current ?? emptyHostCredentialState), error: "Choose the visit reason and companion limit first." };
    }
    const supabase = await createClient<DatabaseWithPendingOnboarding>();
    for (let attempt = 0; attempt < 3; attempt += 1) {
      const credential = createHostCredentials(serverSecret);
      const { data, error } = await supabase.rpc("issue_host_credentials_v2", {
        p_host_code_hash: credential.hostCodeHash,
        p_invitation_token_hash: credential.invitationTokenHash,
        p_purpose: purpose.trim(),
        p_max_companion_count: maxCompanionCount,
      });
      const result = data?.[0];
      if (error?.code === "23505" && attempt < 2) continue;
      if (error || !result) {
        const message = error?.message === "host credential issuance is rate limited"
          ? "Too many refreshes. Please wait a minute and try again."
          : "Fresh credentials could not be created. Please try again.";
        return { ...(current ?? emptyHostCredentialState), error: message };
      }
      const expiresAt = result.invitation_expires_at;
      const cookieStore = await cookies();
      cookieStore.set(hostCredentialCookieName, sealHostCredentials({
        ...identity,
        invitationToken: credential.invitationToken,
        hostCode: credential.hostCode,
        expiresAt,
        purpose: purpose.trim(),
        maxCompanionCount,
      }, serverSecret), {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        path: "/app",
        maxAge: Math.max(1, Math.min(300, Math.floor((Date.parse(expiresAt) - Date.now()) / 1000))),
      });
      return {
        error: null,
        invitationPath: `/visit/register?token=${encodeURIComponent(credential.invitationToken)}`,
        hostCode: credential.hostCode,
        expiresAt,
        purpose: purpose.trim(),
        maxCompanionCount,
      };
    }
    return { ...(current ?? emptyHostCredentialState), error: "Fresh credentials could not be created. Please try again." };
  } catch {
    return { ...emptyHostCredentialState, error: "Credentials are temporarily unavailable. Please try again." };
  }
}
