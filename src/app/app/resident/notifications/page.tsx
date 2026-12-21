import { Bell, CheckCheck } from "lucide-react";
import { BackLink } from "@/components/back-link";
import { Card, CardContent } from "@/components/ui/card";
import { requireActiveMembership } from "@/lib/auth/dal";
import { createClient } from "@/lib/supabase/server";
import type { DatabaseWithPendingOnboarding } from "@/types/pending-database.types";
import { markAllNotificationsRead, markNotificationRead } from "@/app/app/host/notification-actions";

export default async function ResidentNotificationsPage() {
  const context = await requireActiveMembership(["host"]);
  const supabase = await createClient<DatabaseWithPendingOnboarding>();
  const { data: notifications, error } = await supabase.from("resident_notifications").select("id, event_type, message, read_at, created_at").eq("resident_membership_id", context.membership.id).order("created_at", { ascending: false }).limit(100);
  if (error) throw new Error("Unable to load resident notifications.");
  const unread = notifications.filter((item) => !item.read_at).length;
  const formatTime = (value: string) => new Intl.DateTimeFormat("en-NG", { dateStyle: "medium", timeStyle: "short", timeZone: context.organization.timezone }).format(new Date(value));
  return <main className="content-shell"><BackLink className="mb-5" href="/app/resident" label="Back to resident home" /><section className="card"><div className="flex flex-wrap items-start justify-between gap-4"><div><h1 className="section-heading">Notifications</h1><p className="copy">Security gate updates when your visitor enters or leaves.</p></div>{unread ? <form action={markAllNotificationsRead}><button className="button-secondary"><CheckCheck className="mr-2 inline size-4" />Mark all read</button></form> : null}</div></section><section className="mt-6 grid gap-3">{notifications.map((item) => <Card className={`border-white/90 bg-white/70 py-0 shadow-lg ring-black/5 backdrop-blur-xl ${item.read_at ? "opacity-75" : "border-emerald-300/60"}`} key={item.id}><CardContent className="flex items-start gap-3 py-4"><span className={`mt-1 size-2.5 shrink-0 rounded-full ${item.read_at ? "bg-slate-300" : "bg-emerald-500"}`} /><div className="min-w-0 flex-1"><p className="font-semibold text-slate-900">{item.message}</p><p className="mt-1 text-xs text-slate-500">{formatTime(item.created_at)}</p></div>{!item.read_at ? <form action={markNotificationRead}><input type="hidden" name="notificationId" value={item.id} /><button className="link-button text-xs">Mark read</button></form> : null}</CardContent></Card>)}{!notifications.length ? <Card className="border-white/90 bg-white/70 text-center shadow-lg ring-black/5 backdrop-blur-xl"><CardContent className="py-10"><span className="mx-auto flex size-12 items-center justify-center rounded-full bg-emerald-50 text-emerald-700"><Bell className="size-5" /></span><h2 className="mt-4 text-lg font-bold">No notifications yet</h2><p className="mt-2 text-sm text-slate-600">You’ll see an update when Security records your visitor entering or leaving the gate.</p></CardContent></Card> : null}</section></main>;
}
