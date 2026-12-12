"use server";

import { revalidatePath } from "next/cache";
import { requireActiveMembership } from "@/lib/auth/dal";
import { createClient } from "@/lib/supabase/server";
import type { DatabaseWithPendingOnboarding } from "@/types/pending-database.types";

export async function manageNotification(formData: FormData) {
  await requireActiveMembership(["admin"]);
  const notificationId = formData.get("notificationId")?.toString() ?? "";
  const action = formData.get("action")?.toString();
  if (!notificationId || (action !== "read" && action !== "archive")) return;
  const supabase = await createClient<DatabaseWithPendingOnboarding>();
  await supabase.rpc("manage_my_admin_notification", { p_notification_id: notificationId, p_action: action });
  revalidatePath("/app", "layout");
  revalidatePath("/app/admin/notifications");
}

export async function markAllNotificationsRead() {
  await requireActiveMembership(["admin"]);
  const supabase = await createClient<DatabaseWithPendingOnboarding>();
  await supabase.rpc("mark_all_my_admin_notifications_read");
  revalidatePath("/app", "layout");
  revalidatePath("/app/admin/notifications");
}
