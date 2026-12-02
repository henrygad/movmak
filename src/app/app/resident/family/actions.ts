"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireActiveMembership, requireUser } from "@/lib/auth/dal";
import { createInvitationCredential, hashInvitationToken, isPlausibleInvitationToken } from "@/lib/auth/invitations";
import { normalizePhoneNumber } from "@/lib/phones/normalize";
import { createClient } from "@/lib/supabase/server";
import type { DatabaseWithPendingOnboarding } from "@/types/pending-database.types";

export type FamilyInvitationState = { error: string | null; invitationPath: string | null; message: string | null };

export async function inviteFamilyMember(_state: FamilyInvitationState, formData: FormData): Promise<FamilyInvitationState> {
  await requireActiveMembership(["host"]);
  const fullName = formData.get("fullName")?.toString().trim() ?? "";
  const normalizedPhone = normalizePhoneNumber(formData.get("phone")?.toString() ?? "");
  if (fullName.length < 2 || fullName.length > 160) return { error: "Enter the family member's full name.", invitationPath: null, message: null };
  if (!normalizedPhone.ok) return { error: normalizedPhone.error, invitationPath: null, message: null };

  const credential = createInvitationCredential();
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
  const supabase = await createClient<DatabaseWithPendingOnboarding>();
  const { data, error } = await supabase.rpc("create_family_phone_invitation", {
    p_phone_e164: normalizedPhone.value, p_expires_at: expiresAt, p_full_name: fullName, p_token_hash: credential.tokenHash,
  });
  const invitation = data?.[0];
  if (error || !invitation) {
    const duplicate = error?.code === "23505";
    return { error: duplicate ? "A live invitation already exists for that phone number." : "The family invitation could not be created.", invitationPath: null, message: null };
  }

  revalidatePath("/app/resident/family");
  return {
    error: null,
    invitationPath: `/family/accept?token=${encodeURIComponent(credential.token)}`,
    message: "Family invitation created. Copy and send this private link now.",
  };
}

export async function revokeFamilyInvitation(formData: FormData) {
  await requireActiveMembership(["host"]);
  const invitationId = formData.get("invitationId")?.toString() ?? "";
  const supabase = await createClient<DatabaseWithPendingOnboarding>();
  await supabase.rpc("revoke_family_invitation", { p_invitation_id: invitationId });
  revalidatePath("/app/resident/family");
}

export async function acceptFamilyInvitation(formData: FormData) {
  await requireUser();
  const token = formData.get("token")?.toString() ?? "";
  if (!isPlausibleInvitationToken(token)) redirect("/family/accept?error=invalid");
  const supabase = await createClient<DatabaseWithPendingOnboarding>();
  const { error } = await supabase.rpc("accept_family_invitation", { p_token_hash: hashInvitationToken(token) });
  if (error) redirect(`/family/accept?token=${encodeURIComponent(token)}&error=unavailable`);
  redirect("/app/resident");
}
