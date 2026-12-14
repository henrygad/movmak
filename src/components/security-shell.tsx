import Link from "next/link";
import type { ReactNode } from "react";
import { AppIcon } from "@/components/app-icon";
import { SecurityNavigation } from "@/components/security-navigation";

export function SecurityShell({ active, children, organizationName, notificationCount = 0 }: { active: boolean; children: ReactNode; organizationName?: string | null; notificationCount?: number }) {
  return <div className="security-shell">
    <aside className="security-sidebar">
      <Link className="security-brand" href="/app/security" aria-label="Movmak Security home"><span className="security-brand-mark" aria-hidden="true" /><span>Security</span></Link>
      <div className="security-estate"><AppIcon name="building" size={19} /><span>{organizationName ?? "Organization access"}</span></div>
      <SecurityNavigation active={active} />
    </aside>
    <div className="security-workspace">
      <header className="security-topbar">
        <div><p>Organization</p><strong>{organizationName ?? "Account setup"}</strong></div>
        <div className="security-topbar-actions"><span className={`security-live ${active ? "is-active" : ""}`}><i />{active ? "Live" : "Pending"}</span>{active ? <Link className="security-notification-button" href="/app/security/notifications" aria-label={`${notificationCount} Security notifications`}><AppIcon name="bell" size={22} />{notificationCount > 0 ? <span>{notificationCount > 99 ? "99+" : notificationCount}</span> : null}</Link> : null}<Link href="/app/security/profile" aria-label="Personal details"><AppIcon name="security" size={22} /></Link></div>
      </header>
      {children}
    </div>
    <SecurityNavigation active={active} mobile />
  </div>;
}
