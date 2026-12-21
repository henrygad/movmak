"use server";
import { revalidatePath } from "next/cache";
import { requireActiveMembership } from "@/lib/auth/dal";
import { createClient } from "@/lib/supabase/server";
import type { DatabaseWithPendingOnboarding } from "@/types/pending-database.types";
export async function updateReportStatus(formData: FormData) {
  await requireActiveMembership(["admin"]);
  const reportId = formData.get("reportId")?.toString() ?? "";
  const status = formData.get("status")?.toString() ?? "";
  if (!['submitted', 'under_review', 'resolved'].includes(status)) return;
  const supabase = await createClient<DatabaseWithPendingOnboarding>();
  await supabase.rpc("update_security_report_status", { p_report_id: reportId, p_status: status });
  revalidatePath("/app/admin/security-reports");
}

export type RecoveryVerificationState = { error: string | null; message: string | null };

export async function verifyLostPhoneRecovery(
  _state: RecoveryVerificationState,
  formData: FormData,
): Promise<RecoveryVerificationState> {
  await requireActiveMembership(["admin"]);
  const reportId = formData.get("reportId")?.toString() ?? "";
  const verifiedInPerson = formData.get("verifiedInPerson") === "on";
  if (!reportId || !verifiedInPerson) {
    return { error: "Confirm the in-person identity check before continuing.", message: null };
  }

  const supabase = await createClient<DatabaseWithPendingOnboarding>();
  const { data: restored, error } = await supabase.rpc("verify_and_restore_lost_phone_member", {
    p_report_id: reportId,
    p_verified_in_person: verifiedInPerson,
  });
  if (error || restored === null) {
    return { error: "The resident could not be restored. Check that the account is suspended and this report is still awaiting verification.", message: null };
  }

  revalidatePath("/app/admin/security-reports");
  revalidatePath("/app/admin/members");
  return {
    error: null,
    message: restored
      ? "In-person verification was recorded and this resident's account was restored."
      : "In-person verification was recorded. This resident's account stays paused until the household address review is approved.",
  };
}
