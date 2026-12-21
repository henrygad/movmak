"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { AppIcon, type AppIconName } from "@/components/app-icon";

const items: { href: string; label: string; icon: AppIconName; exact?: boolean }[] = [
  { href: "/app/admin", label: "Overview", icon: "overview", exact: true },
  { href: "/app/admin/visits", label: "Visitors", icon: "visitors" },
  { href: "/app/admin/members", label: "Members", icon: "members" },
  { href: "/app/admin/invitations", label: "Join links", icon: "user-plus" },
  { href: "/app/admin/resident-access", label: "Resident access", icon: "resident-access" },
  { href: "/app/admin/vehicles", label: "Vehicles", icon: "vehicles" },
  { href: "/app/admin/security-reports", label: "Security reports", icon: "security-reports" },
  { href: "/app/admin/restrictions", label: "Restrictions", icon: "restrictions" },
  { href: "/app/admin/audit", label: "Audit log", icon: "audit" },
  { href: "/app/admin/reports", label: "Reports", icon: "reports" },
  { href: "/app/admin/settings", label: "Settings", icon: "settings" },
];

export function AdminNavigation() {
  const pathname = usePathname();
  return <nav aria-label="Administrator navigation" className="admin-nav">{items.map((item) => {
    const active = item.exact ? pathname === item.href : pathname.startsWith(item.href);
    return <Link aria-current={active ? "page" : undefined} className="admin-nav-link" data-active={active ? "" : undefined} href={item.href} key={item.href}><AppIcon name={item.icon} size={21} /><span>{item.label}</span></Link>;
  })}</nav>;
}
