"use server";

import { revalidatePath } from "next/cache";
import { requireActiveMembership } from "@/lib/auth/dal";
import { createClient } from "@/lib/supabase/server";
import type { DatabaseWithPendingOnboarding } from "@/types/pending-database.types";

export type VehicleActionState = { error: string | null; message: string | null };

const vehicleTypes = new Set(["car", "suv", "van", "bus", "motorcycle", "tricycle", "truck", "other"]);

export async function saveResidentVehicle(
  _state: VehicleActionState,
  formData: FormData,
): Promise<VehicleActionState> {
  await requireActiveMembership(["host"]);
  const vehicleId = formData.get("vehicleId")?.toString() || null;
  const plate = formData.get("plate")?.toString().trim() ?? "";
  const make = formData.get("make")?.toString().trim() ?? "";
  const model = formData.get("model")?.toString().trim() ?? "";
  const color = formData.get("color")?.toString().trim() ?? "";
  const vehicleType = formData.get("vehicleType")?.toString() ?? "";
  if (plate.length < 3 || plate.length > 24 || make.length < 2 || make.length > 60
    || model.length < 1 || model.length > 60 || color.length < 2 || color.length > 40
    || !vehicleTypes.has(vehicleType)) {
    return { error: "Enter the complete vehicle details.", message: null };
  }
  const supabase = await createClient<DatabaseWithPendingOnboarding>();
  const { error } = await supabase.rpc("save_my_resident_vehicle", {
    p_vehicle_id: vehicleId,
    p_plate: plate,
    p_make: make,
    p_model: model,
    p_color: color,
    p_vehicle_type: vehicleType,
  });
  if (error) {
    return {
      error: error.code === "23505"
        ? "That plate is already registered for an active vehicle in this organization."
        : "The vehicle could not be saved.",
      message: null,
    };
  }
  revalidatePath("/app/resident/vehicles");
  revalidatePath("/app/security/vehicles");
  return { error: null, message: vehicleId ? "Vehicle updated and returned for verification." : "Vehicle submitted for physical verification." };
}

export async function changeResidentVehicleStatus(formData: FormData) {
  await requireActiveMembership(["host"]);
  const vehicleId = formData.get("vehicleId")?.toString() ?? "";
  const status = formData.get("status")?.toString() ?? "";
  if (!vehicleId || !new Set(["inactive", "sold", "stolen"]).has(status)) return;
  const supabase = await createClient<DatabaseWithPendingOnboarding>();
  await supabase.rpc("change_my_resident_vehicle_status", {
    p_vehicle_id: vehicleId,
    p_status: status as "inactive" | "sold" | "stolen",
  });
  revalidatePath("/app/resident/vehicles");
  revalidatePath("/app/security/vehicles");
}
