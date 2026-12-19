"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Building2, Contact, LogOut, Settings, SlidersHorizontal } from "lucide-react";

const items = [
  { href: "/app/admin/settings", label: "Overview", icon: Settings },
  { href: "/app/admin/settings/organization", label: "Organization", icon: Building2 },
  { href: "/app/admin/settings/contact", label: "Contact", icon: Contact },
  { href: "/app/admin/settings/policies", label: "Policies", icon: SlidersHorizontal },
  { href: "/app/admin/settings/account", label: "Account", icon: LogOut },
] as const;

export function SettingsNavigation() {
  const pathname = usePathname();
  return <nav aria-label="Settings sections" className="admin-settings-nav">
    {items.map(({ href, label, icon: Icon }) => {
      const active = href === "/app/admin/settings" ? pathname === href : pathname.startsWith(href);
      return <Link aria-current={active ? "page" : undefined} className="admin-settings-nav-link" href={href} key={href}>
        <Icon aria-hidden="true" className="size-4" />{label}
      </Link>;
    })}
  </nav>;
}
