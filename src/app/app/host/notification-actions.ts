"use server";

import { revalidatePath } from "next/cache";
import { requireActiveMembership } from "@/lib/auth/dal";
import { createClient } from "@/lib/supabase/server";
import type { DatabaseWithPendingOnboarding } from "@/types/pending-database.types";

export async function markNotificationRead(formData: FormData) {
  const context = await requireActiveMembership(["host"]);
  const id = formData.get("notificationId")?.toString() ?? "";
  if (!id) return;
  const supabase = await createClient<DatabaseWithPendingOnboarding>();
  await supabase.from("resident_notifications").update({ read_at: new Date().toISOString() })
    .eq("id", id).eq("resident_membership_id", context.membership.id);
  revalidatePath("/app/resident");
  revalidatePath("/app/resident/notifications");
}

export async function markAllNotificationsRead() {
  const context = await requireActiveMembership(["host"]);
  const supabase = await createClient<DatabaseWithPendingOnboarding>();
  await supabase.from("resident_notifications").update({ read_at: new Date().toISOString() })
    .eq("resident_membership_id", context.membership.id).is("read_at", null);
  revalidatePath("/app/resident");
  revalidatePath("/app/resident/notifications");
}
