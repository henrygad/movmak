import type { ReactNode } from "react";
import { BackLink } from "@/components/back-link";
import { SettingsNavigation } from "./settings-navigation";

export default function AdminSettingsLayout({ children }: { children: ReactNode }) {
  return <>
    <div className="admin-settings-topbar">
      <div className="admin-settings-topbar-inner">
        <div className="flex items-center gap-3">
          <BackLink href="/app/admin" label="Back to administrator dashboard" />
          <span className="text-sm font-semibold text-stone-600">Administrator settings</span>
        </div>
        <SettingsNavigation />
      </div>
    </div>
    {children}
  </>;
}
