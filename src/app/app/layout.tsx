import Link from "next/link";
import type { ReactNode } from "react";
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

export default async function ProtectedLayout({ children }: { children: ReactNode }) {
  const context = await requireUser();
  if (context.kind === "inactive") redirect("/access-inactive");
  if (context.kind === "no_membership") {
    const accountType = accountTypeFromMetadata(context.user.user_metadata);
    if (accountType !== "host" && accountType !== "security") redirect("/onboarding");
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
        {accountType === "security" ? <nav className="mx-auto flex max-w-6xl gap-1 px-4 pt-3 sm:px-8" aria-label="Pending Security navigation"><Link className="app-nav-link" href="/app/security">Dashboard</Link><Link className="app-nav-link" href="/app/security/profile">Personal details</Link></nav> : null}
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
