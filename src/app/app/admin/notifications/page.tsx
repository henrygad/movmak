import Link from "next/link";
import { Archive, ArrowRight, Bell, Check } from "lucide-react";
import { BackLink } from "@/components/back-link";
import { requireActiveMembership } from "@/lib/auth/dal";
import { createClient } from "@/lib/supabase/server";
import type { DatabaseWithPendingOnboarding } from "@/types/pending-database.types";
import { manageNotification, markAllNotificationsRead } from "./actions";

const filters = [
  ["all", "All"],
  ["unread", "Unread"],
  ["membership", "Members"],
  ["vehicle", "Vehicles"],
  ["security_report", "Reports"],
  ["gate", "Gates"],
];

const pendingMembersPath = "/app/admin/invitations?tab=pending";

export default async function AdminNotificationsPage({ searchParams }: { searchParams: Promise<{ filter?: string; error?: string }> }) {
  const context = await requireActiveMembership(["admin"]);
  const params = await searchParams;
  const requestedFilter = params.filter ?? "all";
  const filter = filters.some(([value]) => value === requestedFilter) ? requestedFilter : "all";
  const supabase = await createClient<DatabaseWithPendingOnboarding>();
  const { data: notifications, error } = await supabase.rpc("list_my_admin_notifications", { p_filter: filter });
  if (error) throw new Error("Unable to load notifications.");
  const dateFormat = new Intl.DateTimeFormat("en-NG", { dateStyle: "medium", timeStyle: "short", timeZone: context.organization.timezone });

  return (
    <main className="content-shell">
      <BackLink className="mb-4" href="/app/admin" label="Back to administrator dashboard" />
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="section-heading">Notifications</h1>
        <Link className="button-secondary gap-2" href={pendingMembersPath}>Review pending members <ArrowRight className="size-4" aria-hidden="true" /></Link>
      </header>
      {params.error === "open" ? <p className="alert-error mt-4" role="alert">This notification couldn’t be opened. Please try again.</p> : null}

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <nav className="flex flex-wrap gap-1.5" aria-label="Filter notifications">
          {filters.map(([value, label]) => (
            <Link
              key={value}
              aria-current={filter === value ? "page" : undefined}
              className={`rounded-lg border px-3 py-2 text-sm font-semibold ${filter === value ? "border-emerald-200 bg-emerald-100 text-emerald-900" : "border-stone-200 bg-white/70 text-slate-700 hover:bg-white"}`}
              href={value === "all" ? "/app/admin/notifications" : `/app/admin/notifications?filter=${value}`}
            >{label}</Link>
          ))}
        </nav>
        {(filter === "all" || filter === "unread") && notifications.some((item) => !item.read_at) ? (
          <form action={markAllNotificationsRead}><button className="button-secondary">Mark all read</button></form>
        ) : null}
      </div>

      <section className="mt-4 grid gap-3" aria-label="Notifications inbox">
        {notifications.map((item) => {
          const membership = item.notification_type === "membership";
          const destination = membership ? pendingMembersPath : item.action_path;
          const actionLabel = membership ? "Review requests" : "View details";
          const actionClass = "button-secondary gap-2 after:absolute after:inset-0 after:rounded-2xl";
          return (
            <article className="admin-glass-panel relative p-4 sm:p-5" key={item.notification_id}>
              <div className="flex items-start gap-3">
                <span className={`grid size-9 shrink-0 place-items-center rounded-lg ${item.severity === "critical" ? "bg-red-100 text-red-800" : item.severity === "warning" ? "bg-amber-100 text-amber-900" : "bg-emerald-100 text-emerald-900"}`}>
                  <Bell className="size-4" aria-hidden="true" />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    <h2 className="font-bold text-slate-950">{item.title}</h2>
                    {!item.read_at ? <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-semibold text-emerald-900">Unread</span> : null}
                  </div>
                  <p className="mt-1 break-words text-sm leading-6 text-slate-700">{item.message}</p>
                  <time className="mt-1 block text-xs text-slate-600" dateTime={item.created_at}>{dateFormat.format(new Date(item.created_at))}</time>
                </div>
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                {item.read_at ? (
                  <Link className={actionClass} aria-label={`${actionLabel}: ${item.title}`} href={destination}>{actionLabel} <ArrowRight className="size-4" aria-hidden="true" /></Link>
                ) : (
                  <form action={manageNotification}>
                    <input type="hidden" name="notificationId" value={item.notification_id} />
                    <input type="hidden" name="action" value="open" />
                    <input type="hidden" name="destination" value={destination} />
                    <button className={actionClass} aria-label={`${actionLabel}: ${item.title}`}>{actionLabel} <ArrowRight className="size-4" aria-hidden="true" /></button>
                  </form>
                )}
                {!item.read_at ? (
                  <form action={manageNotification} className="relative z-10">
                    <input type="hidden" name="notificationId" value={item.notification_id} />
                    <input type="hidden" name="action" value="read" />
                    <button className="button-secondary" aria-label="Mark notification read" title="Mark as read"><Check className="size-4" aria-hidden="true" /></button>
                  </form>
                ) : null}
                <form action={manageNotification} className="relative z-10">
                  <input type="hidden" name="notificationId" value={item.notification_id} />
                  <input type="hidden" name="action" value="archive" />
                  <button className="button-secondary" aria-label="Archive notification" title="Archive"><Archive className="size-4" aria-hidden="true" /></button>
                </form>
              </div>
            </article>
          );
        })}
        {!notifications.length ? <p className="admin-glass-panel p-6 text-center text-sm text-slate-700">{filter === "unread" ? "You’re all caught up." : "No notifications to show."}</p> : null}
      </section>
    </main>
  );
}
