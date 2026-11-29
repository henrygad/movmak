"use server";

import { revalidatePath } from "next/cache";
import { requireActiveMembership } from "@/lib/auth/dal";
import { normalizePhoneNumber } from "@/lib/phones/normalize";
import { createClient } from "@/lib/supabase/server";
import type { DatabaseWithPendingOnboarding } from "@/types/pending-database.types";

export type RestrictionState = { error: string | null; message: string | null };

export async function createRestriction(_state: RestrictionState, formData: FormData): Promise<RestrictionState> {
  await requireActiveMembership(["admin"]);
  const fullName = formData.get("fullName")?.toString().trim() ?? "";
  const phoneInput = formData.get("phone")?.toString().trim() ?? "";
  const reason = formData.get("reason")?.toString() ?? "";
  const note = formData.get("note")?.toString().trim() ?? "";
  const expiry = formData.get("expiresAt")?.toString() ?? "";
  if (fullName.length < 2 || fullName.length > 160) return { error: "Enter the person's full name.", message: null };
  const phone = phoneInput ? normalizePhoneNumber(phoneInput) : { ok: true as const, value: "" };
  if (!phone.ok) return { error: phone.error, message: null };
  if (!new Set(["security_incident", "resident_request", "management_decision", "other"]).has(reason)) return { error: "Choose a valid reason.", message: null };
  if (note.length < 10 || note.length > 1000) return { error: "Add a review note between 10 and 1,000 characters.", message: null };
  const expiresAt = expiry ? new Date(expiry) : null;
  if (expiresAt && (!Number.isFinite(expiresAt.getTime()) || expiresAt.getTime() <= Date.now())) return { error: "Choose a future expiry date.", message: null };
  const supabase = await createClient<DatabaseWithPendingOnboarding>();
  const { error } = await supabase.rpc("create_access_restriction", { p_full_name: fullName, p_normalized_phone: phone.value, p_reason_category: reason, p_confidential_note: note, p_expires_at: expiresAt?.toISOString() });
  if (error) return { error: "The restriction could not be created.", message: null };
  revalidatePath("/app/admin/restrictions");
  return { error: null, message: "Restriction created and recorded in the audit history." };
}

export async function updateRestrictionStatus(formData: FormData) {
  await requireActiveMembership(["admin"]);
  const id = formData.get("restrictionId")?.toString() ?? "";
  const status = formData.get("status")?.toString() ?? "";
  if (!id || !new Set(["active", "under_review", "cleared"]).has(status)) return;
  const supabase = await createClient<DatabaseWithPendingOnboarding>();
  const { error } = await supabase.rpc("update_access_restriction_status", { p_restriction_id: id, p_status: status });
  if (!error) revalidatePath("/app/admin/restrictions");
}
