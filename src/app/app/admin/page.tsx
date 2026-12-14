import Link from "next/link";
import { AppIcon, type AppIconName } from "@/components/app-icon";
import { requireActiveMembership } from "@/lib/auth/dal";
import { loadAdminVisits, type AdminVisit } from "@/lib/admin/visits";
import { createClient } from "@/lib/supabase/server";
import type { DatabaseWithPendingOnboarding } from "@/types/pending-database.types";

function activityFor(visit: AdminVisit) {
  if (visit.status === "left") return { text: "Checked out", time: visit.checked_out_at ?? visit.registered_at, icon: "exit" as const, tone: "exit" };
  if (visit.status === "inside") return { text: "Checked in", time: visit.checked_in_at ?? visit.registered_at, icon: "inside" as const, tone: "entry" };
  return { text: "Expected at the gate", time: visit.registered_at, icon: "calendar" as const, tone: "expected" };
}

export default async function AdminAccessPage() {
  const context = await requireActiveMembership(["admin"]);
  const supabase = await createClient<DatabaseWithPendingOnboarding>();
  const [metricsResult, accessResult, vehiclesResult, reportsResult, gatesResult, securityResult, visitsResult] = await Promise.all([
    supabase.rpc("get_admin_visit_metrics"),
    supabase.rpc("list_organization_join_access"),
    supabase.rpc("list_resident_vehicle_inventory", { p_status: "pending" }),
    supabase.rpc("list_organization_security_reports", { p_status: null }),
    supabase.rpc("list_organization_gates"),
    supabase.from("organization_memberships").select("id", { count: "exact", head: true }).eq("organization_id", context.organization.id).eq("role", "security").eq("status", "active"),
    loadAdminVisits(),
  ]);
  if (metricsResult.error || accessResult.error || vehiclesResult.error || reportsResult.error || gatesResult.error || securityResult.error) throw new Error("Unable to load dashboard overview.");

  const counts = { expected: 0, inside: 0, left: 0 };
  metricsResult.data.forEach((metric) => { counts[metric.visit_status] = metric.people_count; });
  const pendingResidents = accessResult.data.filter((record) => record.record_type === "request" && record.status === "pending" && record.role === "host");
  const openReports = reportsResult.data.filter((report) => report.status !== "resolved");
  const activeGates = gatesResult.data.filter((gate) => gate.is_active);
  const cards: { label: string; value: number; href: string; icon: AppIconName; tone: string }[] = [
    { label: "Expected", value: counts.expected, href: "/app/admin/visits?status=expected", icon: "calendar", tone: "green" },
    { label: "Inside", value: counts.inside, href: "/app/admin/visits?status=inside", icon: "inside", tone: "green" },
    { label: "Left", value: counts.left, href: "/app/admin/visits?status=left", icon: "exit", tone: "neutral" },
    { label: "Pending approvals", value: pendingResidents.length, href: "/app/admin/invitations", icon: "pending", tone: "amber" },
  ];
  const formatTime = (value: string) => new Intl.DateTimeFormat("en-NG", { hour: "numeric", minute: "2-digit", timeZone: context.organization.timezone }).format(new Date(value));
  const recent = visitsResult.visits
    .toSorted((a, b) => new Date(activityFor(b).time).getTime() - new Date(activityFor(a).time).getTime())
    .slice(0, 3);
  const attention = [
    { count: pendingResidents.length, label: "residents awaiting approval", href: "/app/admin/invitations", icon: "members" as const, tone: "amber" },
    { count: vehiclesResult.data.length, label: "vehicles awaiting verification", href: "/app/admin/vehicles", icon: "vehicles" as const, tone: "amber" },
    { count: openReports.length, label: "open security reports", href: "/app/admin/security-reports", icon: "security-reports" as const, tone: "red" },
  ];

  return <main className="content-shell admin-overview">
    <section className="admin-overview-heading"><div><p className="eyebrow">Dashboard</p><h1>Administrator dashboard</h1><p>Live organization activity at a glance</p></div><span className="admin-updated-note"><i />Updates automatically</span></section>
    <section className="admin-stat-grid" aria-label="Visitor overview">{cards.map((card, index) => <Link className="admin-stat-card" href={card.href} key={card.label} style={{ animationDelay: `${index * 70}ms` }}><span className="admin-stat-icon" data-tone={card.tone}><AppIcon name={card.icon} size={29} /></span><span><small>{card.label}</small><strong>{card.value}</strong></span></Link>)}</section>

    <section className="admin-dashboard-grid">
      <article className="admin-glass-panel admin-live-panel"><div className="admin-panel-heading"><h2>Live gate activity</h2><Link href="/app/admin/visits">View all</Link></div><div className="admin-timeline">{recent.map((visit) => { const activity = activityFor(visit); return <Link href={`/app/admin/visits?query=${encodeURIComponent(visit.visit_reference)}`} className="admin-timeline-row" key={visit.id}><i className="admin-timeline-dot" /><span className="admin-activity-icon" data-tone={activity.tone}><AppIcon name={activity.icon} size={22} /></span><span className="admin-activity-copy"><strong>{visit.visitorName}</strong><small>{activity.text} &middot; {visit.visit_reference}</small></span><time>{formatTime(activity.time)}</time></Link>; })}{!recent.length ? <div className="admin-empty"><AppIcon name="gate" size={28} /><p>Gate activity will appear here as it happens.</p></div> : null}</div></article>

      <article className="admin-glass-panel"><div className="admin-panel-heading"><h2>Needs attention</h2></div><div className="admin-attention-list">{attention.map((item) => <Link href={item.href} key={item.label}><span className="admin-attention-icon" data-tone={item.tone}><AppIcon name={item.icon} size={22} /></span><strong>{item.count}</strong><span>{item.label}</span><AppIcon className="admin-row-arrow" name="arrow-right" size={19} /></Link>)}</div></article>

      <article className="admin-glass-panel admin-quick-panel"><div className="admin-panel-heading"><h2>Quick actions</h2></div><div className="admin-quick-actions"><Link href="/app/admin/invitations"><AppIcon name="user-plus" size={29} /><span>Invite member</span></Link><Link href="/app/admin/visits"><AppIcon name="visitors" size={29} /><span>View visitors</span></Link><Link href="/app/admin/reports"><AppIcon name="printer" size={29} /><span>Print report</span></Link></div></article>

      <article className="admin-glass-panel admin-gate-panel"><div className="admin-panel-heading"><h2>Gate status</h2><Link href="/app/admin/resident-access">Manage</Link></div><div className="admin-gate-row"><span><AppIcon name="gate" size={22} /></span><p><strong>{activeGates[0]?.gate_name ?? "No active gate"}</strong><small className={activeGates.length ? "online" : "offline"}>{activeGates.length ? "Online" : "Needs setup"}</small></p></div><div className="admin-gate-row"><span><AppIcon name="security" size={22} /></span><p><strong>Security accounts</strong><small>{securityResult.count ?? 0} active</small></p></div></article>
    </section>
  </main>;
}
