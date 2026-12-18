"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireActiveMembership } from "@/lib/auth/dal";
import { createClient } from "@/lib/supabase/server";
import type { DatabaseWithPendingOnboarding } from "@/types/pending-database.types";

export async function manageNotification(formData: FormData) {
  await requireActiveMembership(["admin"]);
  const notificationId = formData.get("notificationId")?.toString() ?? "";
  const action = formData.get("action")?.toString();
  if (!notificationId || (action !== "read" && action !== "archive" && action !== "open")) return;
  const supabase = await createClient<DatabaseWithPendingOnboarding>();
  const { data, error } = await supabase.rpc("manage_my_admin_notification", {
    p_notification_id: notificationId,
    p_action: action === "open" ? "read" : action,
  });
  if (action === "open" && (error || !data)) redirect("/app/admin/notifications?error=open");
  revalidatePath("/app", "layout");
  revalidatePath("/app/admin/notifications");
  if (action === "open") {
    const origin = "https://movmak.com";
    const target = URL.parse(formData.get("destination")?.toString() ?? "", origin);
    const isAdminPath = target?.origin === origin && (target.pathname === "/app/admin" || target.pathname.startsWith("/app/admin/"));
    redirect(isAdminPath ? target.pathname + target.search + target.hash : "/app/admin/notifications");
  }
}

export async function markAllNotificationsRead() {
  await requireActiveMembership(["admin"]);
  const supabase = await createClient<DatabaseWithPendingOnboarding>();
  await supabase.rpc("mark_all_my_admin_notifications_read");
  revalidatePath("/app", "layout");
  revalidatePath("/app/admin/notifications");
}
