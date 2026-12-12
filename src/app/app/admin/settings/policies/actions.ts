"use server";

import { revalidatePath } from "next/cache";
import { requireActiveMembership } from "@/lib/auth/dal";
import { normalizePhoneNumber } from "@/lib/phones/normalize";
import { VISIT_PURPOSES } from "@/lib/visits/validation";
import { createClient } from "@/lib/supabase/server";
import type { DatabaseWithPendingOnboarding } from "@/types/pending-database.types";

export type PolicyState = { error: string | null; message: string | null };

export async function updatePolicies(_state: PolicyState, formData: FormData): Promise<PolicyState> {
  await requireActiveMembership(["admin"]);
  const purposes = formData.getAll("purposes").map(String).filter((item) => VISIT_PURPOSES.includes(item as typeof VISIT_PURPOSES[number]));
  const rawPhone = formData.get("emergencyPhone")?.toString().trim() ?? "";
  const phone = rawPhone ? normalizePhoneNumber(rawPhone) : { ok: true as const, value: "" };
  const maxCompanions = Number(formData.get("maxCompanions"));
  const retentionDays = Number(formData.get("retentionDays"));
  if (!phone.ok) return { error: phone.error, message: null };
  if (!purposes.length) return { error: "Choose at least one allowed visit purpose.", message: null };
  if (!Number.isInteger(maxCompanions) || maxCompanions < 0 || maxCompanions > 99) return { error: "Enter a companion limit between 0 and 99.", message: null };
  if (!Number.isInteger(retentionDays) || retentionDays < 30 || retentionDays > 2555) return { error: "Choose a retention period between 30 days and 7 years.", message: null };
  const supabase = await createClient<DatabaseWithPendingOnboarding>();
  const { error } = await supabase.rpc("update_organization_policies", {
    p_timezone: formData.get("timezone")?.toString() ?? "Africa/Lagos",
    p_emergency_contact_name: formData.get("emergencyName")?.toString().trim() || null,
    p_emergency_contact_phone: phone.value || null,
    p_gate_instructions: formData.get("gateInstructions")?.toString().trim() || null,
    p_max_visitor_companions: maxCompanions,
    p_allowed_visitor_purposes: purposes,
    p_visitor_data_retention_days: retentionDays,
  });
  if (error) return { error: "Organization policies could not be saved.", message: null };
  revalidatePath("/app", "layout");
  return { error: null, message: "Organization policies updated." };
}
