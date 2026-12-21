"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireActiveMembership } from "@/lib/auth/dal";
import { createClient } from "@/lib/supabase/server";
import type { DatabaseWithPendingOnboarding } from "@/types/pending-database.types";

export type ReportState = { error: string | null; message: string | null };

export async function submitSecurityReport(_state: ReportState, formData: FormData): Promise<ReportState> {
  await requireActiveMembership(["host"]);
  const category = formData.get("category")?.toString().trim() ?? "";
  const details = formData.get("details")?.toString().trim() ?? "";
  if (category.length < 2 || category.length > 80) return { error: "Choose a report category.", message: null };
  if (details.length < 10 || details.length > 2000) return { error: "Enter between 10 and 2,000 characters.", message: null };
  const supabase = await createClient<DatabaseWithPendingOnboarding>();
  if (category === "Lost or stolen phone or number") {
    const { error } = await supabase.rpc("report_my_lost_phone", { p_details: details });
    if (error) return { error: "Your account could not be suspended. Contact your organization administrator directly.", message: null };
    const { error: signOutError } = await supabase.auth.signOut({ scope: "global" });
    if (signOutError) {
      console.error("Global sign-out after lost-phone report failed.", { code: signOutError.code });
      await supabase.auth.signOut({ scope: "local" });
    }
    redirect("/login/resident?recovery=reported");
  }

  const { error } = await supabase.rpc("submit_resident_security_report", { p_category: category, p_details: details });
  if (error) return { error: "The security report could not be submitted.", message: null };
  revalidatePath("/app/resident/reports");
  return { error: null, message: "Security report submitted." };
}
