import Link from "next/link";
import type { ReactNode } from "react";
import { AppIcon } from "@/components/app-icon";
import { ResidentNavigation } from "@/components/resident-navigation";

export function ResidentShell({ active, children, organizationName, notificationCount = 0 }: { active: boolean; children: ReactNode; organizationName?: string | null; notificationCount?: number }) {
  return <div className="resident-shell">
    <aside className="resident-sidebar">
      <Link className="resident-brand" href="/app/resident" aria-label="Movmak Resident home"><span className="resident-brand-mark" aria-hidden="true" /><span>Resident</span></Link>
      <div className="resident-estate"><AppIcon name="building" size={19} /><span>{organizationName ?? "Resident account"}</span></div>
      <ResidentNavigation active={active} />
    </aside>
    <div className="resident-workspace">
      <header className="resident-topbar">
        <div><p>Organization</p><strong>{organizationName ?? "Account setup"}</strong></div>
        <div className="resident-topbar-actions">{active ? <Link className="resident-notification-button" href="/app/resident/notifications" aria-label={`${notificationCount} unread resident notifications`}><AppIcon name="bell" size={22} />{notificationCount > 0 ? <span>{notificationCount > 99 ? "99+" : notificationCount}</span> : null}</Link> : null}<Link href={active ? "/app/resident/settings" : "/app/resident"} aria-label={active ? "Resident settings" : "Resident dashboard"}><AppIcon name="settings" size={22} /></Link></div>
      </header>
      {children}
    </div>
    <ResidentNavigation active={active} mobile />
  </div>;
}
