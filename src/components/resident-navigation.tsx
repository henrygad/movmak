"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { AppIcon, type AppIconName } from "@/components/app-icon";

const activeItems: { href: string; label: string; icon: AppIconName; exact?: boolean }[] = [
  { href: "/app/resident", label: "Home", icon: "overview", exact: true },
  { href: "/app/resident/visitors", label: "Visitors", icon: "visitors" },
  { href: "/app/resident/family", label: "Family", icon: "members" },
  { href: "/app/resident/settings", label: "Settings", icon: "settings" },
];

const pendingItems = [{ href: "/app/resident", label: "Home", icon: "overview" as const, exact: true }];

export function ResidentNavigation({ active, mobile = false }: { active: boolean; mobile?: boolean }) {
  const pathname = usePathname();
  const items = active ? activeItems : pendingItems;
  return <nav className={mobile ? "resident-bottom-nav" : "resident-nav"} aria-label={mobile ? "Resident mobile navigation" : "Resident navigation"}>{items.map((item) => {
    const selected = item.exact ? pathname === item.href : pathname.startsWith(item.href);
    return <Link aria-current={selected ? "page" : undefined} className="resident-nav-link" data-active={selected ? "" : undefined} href={item.href} key={item.href}><AppIcon name={item.icon} size={mobile ? 21 : 20} /><span>{item.label}</span></Link>;
  })}</nav>;
}
