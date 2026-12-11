import Link from "next/link";
import { Bell, Car, FileWarning, UserRoundCheck, Warehouse } from "lucide-react";
import { requireActiveMembership } from "@/lib/auth/dal";
import { createClient } from "@/lib/supabase/server";
import type { DatabaseWithPendingOnboarding } from "@/types/pending-database.types";

export default async function AdminNotificationsPage() {
  await requireActiveMembership(["admin"]);
  const supabase = await createClient<DatabaseWithPendingOnboarding>();
  const [membersResult, vehiclesResult, reportsResult, gatesResult] = await Promise.all([
    supabase.rpc("list_organization_join_access"),
    supabase.rpc("list_resident_vehicle_inventory", { p_status: "pending" }),
    supabase.rpc("list_organization_security_reports", { p_status: null }),
    supabase.rpc("list_organization_gates"),
  ]);
  if (membersResult.error || vehiclesResult.error || reportsResult.error || gatesResult.error) throw new Error("Unable to load notifications.");
  const pendingMembers = membersResult.data.filter((item) => item.record_type === "request" && item.status === "pending");
  const openReports = reportsResult.data.filter((item) => item.status !== "resolved");
  const activeGates = gatesResult.data.filter((item) => item.is_active);
  const notifications = [
    { title: "Pending member approvals", copy: `${pendingMembers.length} ${pendingMembers.length === 1 ? "person is" : "people are"} waiting for review.`, count: pendingMembers.length, href: "/app/admin/invitations", icon: UserRoundCheck, important: pendingMembers.length > 0 },
    { title: "Vehicles awaiting verification", copy: `${vehiclesResult.data.length} ${vehiclesResult.data.length === 1 ? "vehicle needs" : "vehicles need"} physical verification by Security.`, count: vehiclesResult.data.length, href: "/app/admin/vehicles", icon: Car, important: vehiclesResult.data.length > 0 },
    { title: "Open security reports", copy: `${openReports.length} ${openReports.length === 1 ? "report requires" : "reports require"} administrator attention.`, count: openReports.length, href: "/app/admin/security-reports", icon: FileWarning, important: openReports.length > 0 },
    { title: "Gate configuration", copy: activeGates.length ? `${activeGates.length} active ${activeGates.length === 1 ? "gate" : "gates"} configured.` : "No active gate is configured.", count: activeGates.length, href: "/app/admin/resident-access", icon: Warehouse, important: activeGates.length === 0 },
  ];
  const attentionCount = notifications.filter((item) => item.important).length;
  return <main className="content-shell"><section className="admin-page-heading"><div><p className="eyebrow">Administrator attention centre</p><h1 className="title">Notifications</h1><p className="copy">Pending approvals, reports and operational items that may need action.</p></div><span className="admin-heading-icon hidden sm:grid"><Bell className="size-7" /></span></section><section className="mt-6 grid gap-4">{notifications.map((item) => <Link className="admin-glass-panel flex items-center gap-4 p-5 transition hover:border-emerald-300/50" href={item.href} key={item.title}><span className={`grid size-12 shrink-0 place-items-center rounded-xl ${item.important ? "bg-amber-300/15 text-amber-300" : "bg-emerald-300/15 text-emerald-300"}`}><item.icon className="size-6" /></span><span className="min-w-0 flex-1"><strong className="block text-white">{item.title}</strong><small className="mt-1 block text-sm leading-5 text-emerald-50/60">{item.copy}</small></span><strong className="text-2xl text-white">{item.count}</strong></Link>)}</section>{attentionCount === 0 ? <p className="mt-6 rounded-2xl border border-emerald-300/20 bg-emerald-300/10 p-5 text-sm font-semibold text-emerald-100">Everything is up to date.</p> : null}</main>;
}
