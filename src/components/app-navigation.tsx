"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { OrganizationRole } from "@/lib/auth/access";

type NavigationLink = readonly [label: string, href: string];

const links = {
  admin: [["Overview", "/app/admin"], ["Visitors", "/app/admin/visits"], ["Members", "/app/admin/invitations"], ["More", "/app/admin/more"]],
  host: [["Home", "/app/resident"], ["Visitors", "/app/resident/visitors/new"], ["Family", "/app/resident/family"], ["Settings", "/app/resident/settings"]],
  security: [["Gate home", "/app/security"], ["Scan QR", "/app/security/scan"], ["New visitor", "/app/security/new"], ["Inside", "/app/security/inside"], ["Settings", "/app/security/settings"]],
} satisfies Record<OrganizationRole, readonly NavigationLink[]>;

function isActivePath(pathname: string, href: string) {
  return pathname === href || (href !== "/app/admin" && href !== "/app/security" && href !== "/app/resident" && pathname.startsWith(`${href}/`));
}

export function AppNavigation({ role }: { role: OrganizationRole }) {
  const pathname = usePathname();
  const roleLabel = role === "host" ? "resident" : role;

  return <nav className="app-nav" aria-label={`${roleLabel} navigation`}>
    {links[role].map(([label, href]) => {
      const active = isActivePath(pathname, href);
      return <Link className="app-nav-link" data-active={active || undefined} aria-current={active ? "page" : undefined} href={href} key={href}>{label}</Link>;
    })}
  </nav>;
}
