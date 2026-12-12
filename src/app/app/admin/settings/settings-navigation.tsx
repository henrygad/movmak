"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BackLink } from "@/components/back-link";

const items = [
  ["/app/admin/settings", "Settings home"],
  ["/app/admin/settings/organization", "Organization"],
  ["/app/admin/settings/contact", "Contact details"],
  ["/app/admin/settings/policies", "Policies"],
  ["/app/admin/settings/account", "Account"],
] as const;

export function SettingsNavigation() {
  const pathname = usePathname();
  return <nav aria-label="Settings sections" className="flex items-center gap-2 overflow-x-auto pb-1">
    <BackLink href="/app/admin" label="Back to administrator dashboard" />
    {items.map(([href, label]) => {
      const active = pathname === href;
      return <Link aria-current={active ? "page" : undefined} className={`shrink-0 rounded-xl border px-4 py-2.5 text-sm font-semibold transition ${active ? "border-emerald-300 bg-emerald-300 text-emerald-950" : "border-white/15 bg-white/[0.055] text-emerald-50 hover:border-emerald-200/40 hover:bg-white/10"}`} href={href} key={href}>{label}</Link>;
    })}
  </nav>;
}
