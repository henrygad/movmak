"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { AppIcon, type AppIconName } from "@/components/app-icon";

const activeItems: { href: string; label: string; icon: AppIconName; exact?: boolean; mobile?: boolean }[] = [
  { href: "/app/security", label: "Home", icon: "overview", exact: true, mobile: true },
  { href: "/app/security/scan", label: "Scan", icon: "gate", mobile: true },
  { href: "/app/security/new", label: "New visitor", icon: "user-plus" },
  { href: "/app/security/inside", label: "Inside", icon: "inside", mobile: true },
  { href: "/app/security/locations", label: "Resident checks", icon: "resident-access" },
  { href: "/app/security/vehicles", label: "Vehicles", icon: "vehicles" },
  { href: "/app/security/visits", label: "Visit history", icon: "visitors" },
  { href: "/app/security/settings", label: "Settings", icon: "settings", mobile: true },
];

const pendingItems = [
  { href: "/app/security", label: "Dashboard", icon: "overview" as const, exact: true, mobile: true },
  { href: "/app/security/profile", label: "Personal details", icon: "security" as const, mobile: true },
];

export function SecurityNavigation({ active, mobile = false }: { active: boolean; mobile?: boolean }) {
  const pathname = usePathname();
  const items = (active ? activeItems : pendingItems).filter((item) => !mobile || item.mobile);
  return <nav className={mobile ? "security-bottom-nav" : "security-nav"} aria-label={mobile ? "Security mobile navigation" : "Security navigation"}>{items.map((item) => {
    const selected = item.exact ? pathname === item.href : pathname.startsWith(item.href);
    return <Link aria-current={selected ? "page" : undefined} className="security-nav-link" data-active={selected ? "" : undefined} href={item.href} key={item.href}><AppIcon name={item.icon} size={mobile ? 21 : 20} /><span>{item.label}</span></Link>;
  })}</nav>;
}
