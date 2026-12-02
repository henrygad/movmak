"use server";

import { revalidatePath } from "next/cache";
import { requireActiveMembership } from "@/lib/auth/dal";
import { createClient } from "@/lib/supabase/server";
import type { DatabaseWithPendingOnboarding } from "@/types/pending-database.types";

export type GateActionState = { error: string | null; message: string | null };

export async function saveOrganizationGate(
  _state: GateActionState,
  formData: FormData,
): Promise<GateActionState> {
  await requireActiveMembership(["admin"]);
  const gateId = formData.get("gateId")?.toString() || null;
  const name = formData.get("name")?.toString().trim() ?? "";
  const isActive = gateId ? formData.get("isActive") === "on" : true;
  if (name.length < 2 || name.length > 80) return { error: "Enter a gate name between 2 and 80 characters.", message: null };
  const supabase = await createClient<DatabaseWithPendingOnboarding>();
  const { error } = await supabase.rpc("manage_organization_gate", {
    p_gate_id: gateId,
    p_name: name,
    p_is_active: isActive,
  });
  if (error) {
    return {
      error: error.message.includes("one gate") ? "At least one gate must remain active." : "The gate could not be saved.",
      message: null,
    };
  }
  revalidatePath("/app/admin/resident-access");
  revalidatePath("/app/security/resident-access");
  return { error: null, message: gateId ? "Gate updated." : "Gate added." };
}
