import Link from "next/link";
import type { ReactNode } from "react";
import { logout } from "@/app/login/actions";
import { AdminLiveIndicator } from "@/components/admin-live-indicator";
import { AdminNavigation } from "@/components/admin-navigation";
import { AppIcon } from "@/components/app-icon";
import { MovmakLogo } from "@/components/movmak-logo";

function initials(name: string) {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]?.toUpperCase()).join("") || "A";
}

export function AdminShell({ children, organizationName, adminName, addressComplete }: { children: ReactNode; organizationName: string; adminName: string; addressComplete: boolean }) {
  return <div className="admin-shell">
    <aside className="admin-sidebar">
      <Link className="admin-wordmark" href="/app/admin" aria-label="Movmak administrator home"><MovmakLogo theme="light" size="large" /></Link>
      <AdminNavigation />
    </aside>
    <div className="admin-workspace">
      <header className="admin-topbar">
        <div className="admin-org-switcher"><AppIcon name="building" size={22} /><span>{organizationName}</span></div>
        <div className="admin-topbar-actions">
          <AdminLiveIndicator />
          <Link className="admin-icon-button" href="/app/admin/invitations" aria-label="View pending approvals"><AppIcon name="bell" size={23} /><i /></Link>
          <div className="admin-account"><span className="admin-avatar">{initials(adminName)}</span><span className="admin-account-name">{adminName}</span><form action={logout}><button type="submit">Sign out</button></form></div>
        </div>
      </header>
      {!addressComplete ? <div className="admin-address-alert" role="alert"><strong>Organization address required.</strong> Add it in <Link href="/app/admin/settings">Settings</Link> before new residents can apply.</div> : null}
      {children}
    </div>
  </div>;
}
