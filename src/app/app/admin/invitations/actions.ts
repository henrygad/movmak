"use server";

import { createInvitationCredential, isOrganizationRole, isValidInvitationEmail, normalizeEmail } from "@/lib/auth/invitations";
import { requireActiveMembership } from "@/lib/auth/dal";
import { createClient } from "@/lib/supabase/server";
import type { DatabaseWithPendingOnboarding } from "@/types/pending-database.types";
import { revalidatePath } from "next/cache";
import { isMembershipStatus } from "@/lib/admin/members";
import { invitedSignupPath } from "@/lib/auth/signup-flow";

export type InvitationState = { error: string | null; invitationPath: string | null };

export async function createInvitation(_state: InvitationState, formData: FormData): Promise<InvitationState> {
  const context = await requireActiveMembership(["admin"]);
  const email = normalizeEmail(formData.get("email")?.toString() ?? "");
  const roleValue = formData.get("role")?.toString() ?? "";
  if (!isValidInvitationEmail(email)) return { error: "Enter a valid email address.", invitationPath: null };
  if (!isOrganizationRole(roleValue)) return { error: "Choose a valid organization role.", invitationPath: null };

  const credential = createInvitationCredential();
  const expiresAt = new Date(Date.now() + 48 * 60 * 60 * 1000).toISOString();
  const supabase = await createClient<DatabaseWithPendingOnboarding>();
  const { error } = await supabase.rpc("create_membership_invitation", {
    p_expires_at: expiresAt,
    p_invited_email: email,
    p_organization_id: context.organization.id,
    p_role: roleValue,
    p_token_hash: credential.tokenHash,
  });
  if (error) return { error: "The invitation could not be created.", invitationPath: null };
  return { error: null, invitationPath: invitedSignupPath(roleValue, credential.token) };
}

export type MemberActionState = { error: string | null; message: string | null };

export async function updateMembership(_state: MemberActionState, formData: FormData): Promise<MemberActionState> {
  const context = await requireActiveMembership(["admin"]);
  const membershipId = formData.get("membershipId")?.toString() ?? "";
  const role = formData.get("role")?.toString() ?? "";
  const status = formData.get("status")?.toString() ?? "";
  if (!membershipId || !isOrganizationRole(role) || !isMembershipStatus(status)) return { error: "Choose a valid membership status.", message: null };
  const supabase = await createClient<DatabaseWithPendingOnboarding>();
  if (formData.get("lostPhoneReport") === "on") {
    const details = formData.get("lostPhoneDetails")?.toString().trim() ?? "";
    if (role !== "host" || status !== "suspended") {
      return { error: "Choose the resident role and suspended status to record a lost-phone report.", message: null };
    }
    if (details.length < 10 || details.length > 2000) {
      return { error: "Enter between 10 and 2,000 characters about the reported loss.", message: null };
    }
    const { error } = await supabase.rpc("report_lost_phone_for_member", {
      p_membership_id: membershipId,
      p_details: details,
    });
    if (error) return { error: "The lost-phone report could not be recorded.", message: null };
    revalidatePath("/app/admin/invitations");
    revalidatePath("/app/admin/members");
    revalidatePath("/app/admin/security-reports");
    return { error: null, message: "Lost-phone report recorded. Only this resident's membership was suspended." };
  }

  const { error } = await supabase.rpc("manage_organization_membership", {
    p_membership_id: membershipId, p_organization_id: context.organization.id,
    p_role: role, p_status: status,
  });
  if (error) {
    const message = error.message === "resident location must be verified before reapproval"
      ? "Security must verify the changed resident location before reapproval."
      : error.message.includes("lost-phone recovery requires recorded in-person verification")
        ? "Complete and record the in-person check on this resident's lost-phone security report before restoring access."
      : "The membership could not be updated. You cannot change your own access or remove the last active administrator.";
    return { error: message, message: null };
  }
  revalidatePath("/app/admin/invitations");
  return { error: null, message: "Membership status updated." };
}

export async function revokeInvitation(invitationId: string): Promise<MemberActionState> {
  const context = await requireActiveMembership(["admin"]);
  const supabase = await createClient<DatabaseWithPendingOnboarding>();
  const { data, error } = await supabase.rpc("revoke_membership_invitation", {
    p_invitation_id: invitationId, p_organization_id: context.organization.id,
  });
  if (error || !data) return { error: "The invitation is no longer available for revocation.", message: null };
  revalidatePath("/app/admin/invitations");
  return { error: null, message: "Invitation revoked." };
}

export type JoinLinkState = { error: string | null; joinLinkId: string | null; joinPath: string | null; message: string | null };

export async function createJoinLink(_state: JoinLinkState, formData: FormData): Promise<JoinLinkState> {
  await requireActiveMembership(["admin"]);
  const role = formData.get("role")?.toString() ?? "";
  const durationDays = Number(formData.get("durationDays"));
  if ((role !== "host" && role !== "security") || ![1, 7, 30].includes(durationDays)) return { error: "Choose a valid member role and expiry.", joinLinkId: null, joinPath: null, message: null };
  const credential = createInvitationCredential();
  const supabase = await createClient<DatabaseWithPendingOnboarding>();
  const { data, error } = await supabase.rpc("create_organization_join_link", {
    p_default_role: role, p_token_hash: credential.tokenHash,
    p_expires_at: new Date(Date.now() + durationDays * 86_400_000).toISOString(),
  });
  const result = data?.[0];
  if (error || !result) return { error: "The join link could not be created.", joinLinkId: null, joinPath: null, message: null };
  revalidatePath("/app/admin/invitations");
  return { error: null, joinLinkId: result.join_link_id, joinPath: invitedSignupPath(role, credential.token), message: "Join link created." };
}

export async function revokeJoinLink(joinLinkId: string): Promise<MemberActionState> {
  await requireActiveMembership(["admin"]);
  const supabase = await createClient<DatabaseWithPendingOnboarding>();
  const { data, error } = await supabase.rpc("revoke_organization_join_link", { p_join_link_id: joinLinkId });
  if (error || !data) return { error: "The join link is no longer available.", message: null };
  revalidatePath("/app/admin/invitations");
  return { error: null, message: "Join link revoked." };
}

export async function reviewMembershipRequest(_state: MemberActionState, formData: FormData): Promise<MemberActionState> {
  await requireActiveMembership(["admin"]);
  const requestId = formData.get("requestId")?.toString() ?? "";
  const decision = formData.get("decision")?.toString() ?? "";
  const role = formData.get("role")?.toString() ?? "";
  if (!requestId || !["approve", "reject"].includes(decision) || !isOrganizationRole(role)) return { error: "Choose a valid action and role.", message: null };
  const supabase = await createClient<DatabaseWithPendingOnboarding>();
  const { error } = await supabase.rpc("review_organization_membership_request", { p_assigned_role: role, p_decision: decision, p_request_id: requestId });
  if (error) {
    console.error("Membership request review failed", { code: error.code, message: error.message });
    const message = error.message === "host location must be verified before approval"
      ? "Security must verify this resident's location before approval."
      : error.message === "member profile requires a full name"
        ? "The member must add a full name before approval."
        : "The membership request could not be updated.";
    return { error: message, message: null };
  }
  revalidatePath("/app/admin/invitations");
  return { error: null, message: decision === "approve" ? "Member approved." : "Request rejected." };
}
