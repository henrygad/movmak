import Link from "next/link";
import type { ReactNode } from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth/dal";
import { logout } from "@/app/login/actions";
import { AppNavigation } from "@/components/app-navigation";
import { accountTypeFromMetadata, workspacePathForRole } from "@/lib/auth/signup-flow";
import { createClient } from "@/lib/supabase/server";
import type { DatabaseWithPendingOnboarding } from "@/types/pending-database.types";
import { WorkspaceLiveRefresh } from "@/components/workspace-live-refresh";
import { AdminShell } from "@/components/admin-shell";
import { ActionToastBridge } from "@/components/action-toast-bridge";
import { SecurityShell } from "@/components/security-shell";
import { ResidentShell } from "@/components/resident-shell";
import { noIndexMetadata } from "@/lib/seo";

export const metadata: Metadata = noIndexMetadata;

export default async function ProtectedLayout({ children }: { children: ReactNode }) {
  const context = await requireUser();
  if (context.kind === "inactive") redirect("/access-inactive");
  if (context.kind === "no_membership") {
    const accountType = accountTypeFromMetadata(context.user.user_metadata);
    if (accountType !== "host" && accountType !== "security") redirect("/onboarding");
    if (accountType === "security") return <>
      <ActionToastBridge />
      <WorkspaceLiveRefresh />
      <SecurityShell active={false}>{children}</SecurityShell>
    </>;
    if (accountType === "host") return <>
      <ActionToastBridge />
      <WorkspaceLiveRefresh />
      <ResidentShell active={false}>{children}</ResidentShell>
    </>;
    return (
      <div className="min-h-screen bg-slate-50">
        <ActionToastBridge />
        <WorkspaceLiveRefresh />
        <header className="app-header">
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-4 sm:px-8">
            <Link href={workspacePathForRole(accountType)} className="wordmark" aria-label="Movmak home"><span className="wordmark-mark">M</span><span>Movmak</span></Link>
            <div className="flex shrink-0 items-center gap-3"><span className="status-badge status-expected capitalize">{accountType === "host" ? "resident" : accountType} account</span><form action={logout}><button className="button-ghost" type="submit">Sign out</button></form></div>
          </div>
        </header>
        {children}
      </div>
    );
  }
  if (context.membership.role === "admin") {
    const supabase = await createClient<DatabaseWithPendingOnboarding>();
    const [{ data: organization }, { data: unreadNotifications }] = await Promise.all([
      supabase.from("organizations").select("physical_address").eq("id", context.organization.id).maybeSingle(),
      supabase.rpc("get_my_admin_notification_count"),
    ]);
    return <>
      <ActionToastBridge />
      <WorkspaceLiveRefresh />
      <AdminShell
        addressComplete={Boolean(organization?.physical_address)}
        organizationName={context.organization.name}
        unreadNotifications={unreadNotifications ?? 0}
      >{children}</AdminShell>
    </>;
  }
  if (context.membership.role === "security") {
    const supabase = await createClient<DatabaseWithPendingOnboarding>();
    const [{ data: locations }, { data: vehicles }] = await Promise.all([
      supabase.rpc("list_pending_host_location_verifications"),
      supabase.rpc("list_resident_vehicle_inventory", { p_status: "pending" }),
    ]);
    const notificationCount = (locations ?? []).filter((item) => !item.location_verified_at).length + (vehicles?.length ?? 0);
    return <>
      <ActionToastBridge />
      <WorkspaceLiveRefresh />
      <SecurityShell active organizationName={context.organization.name} notificationCount={notificationCount}>{children}</SecurityShell>
    </>;
  }
  if (context.membership.role === "host") {
    const supabase = await createClient<DatabaseWithPendingOnboarding>();
    const { count } = await supabase.from("resident_notifications").select("id", { count: "exact", head: true }).eq("resident_membership_id", context.membership.id).is("read_at", null);
    return <>
      <ActionToastBridge />
      <WorkspaceLiveRefresh />
      <ResidentShell active organizationName={context.organization.name} notificationCount={count ?? 0}>{children}</ResidentShell>
    </>;
  }
  return (
    <div className="min-h-screen bg-slate-50">
      <ActionToastBridge />
      <WorkspaceLiveRefresh />
      <header className="app-header">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-4 sm:px-8">
          <div className="flex min-w-0 items-center gap-3"><Link href="/app" className="wordmark" aria-label="Movmak home"><span className="wordmark-mark">M</span><span>Movmak</span></Link><span className="hidden h-6 w-px bg-slate-200 sm:block" /><p className="truncate text-sm text-slate-500">{context.organization.name}</p></div>
          <div className="flex shrink-0 items-center gap-3"><span className="status-badge status-active capitalize">{context.membership.role === "host" ? "resident" : context.membership.role}</span><form action={logout}><button className="button-ghost" type="submit">Sign out</button></form></div>
        </div>
        <div className="mx-auto max-w-6xl px-4 sm:px-8"><AppNavigation role={context.membership.role} /></div>
      </header>
      {children}
    </div>
  );
}
