import Link from "next/link";
import type { ReactNode } from "react";
import { AdminLiveIndicator } from "@/components/admin-live-indicator";
import { AdminNavigation } from "@/components/admin-navigation";
import { AppIcon } from "@/components/app-icon";

export function AdminShell({ children, organizationName, addressComplete, unreadNotifications }: { children: ReactNode; organizationName: string; addressComplete: boolean; unreadNotifications: number }) {
  return <div className="admin-shell">
    <aside className="admin-sidebar">
      <Link className="admin-wordmark" href="/app/admin" aria-label="Movmak administrator home"><span className="admin-logo-mark" aria-hidden="true" /><span>Administrator</span></Link>
      <AdminNavigation />
    </aside>
    <div className="admin-workspace">
      <header className="admin-topbar">
        <div className="admin-org-switcher"><AppIcon name="building" size={22} /><span><small>Organization</small><strong>{organizationName}</strong></span></div>
        <div className="admin-topbar-actions">
          <AdminLiveIndicator />
          <Link className="admin-icon-button" href="/app/admin/notifications" aria-label={`${unreadNotifications} unread notifications`}><AppIcon name="bell" size={23} />{unreadNotifications > 0 ? <><i /><span className="sr-only">{unreadNotifications} unread</span></> : null}</Link>
        </div>
      </header>
      {!addressComplete ? <div className="admin-address-alert" role="alert"><strong>Organization address required.</strong> Add it in <Link href="/app/admin/settings">Settings</Link> before new residents can apply.</div> : null}
      {children}
    </div>
  </div>;
}
