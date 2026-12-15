import "server-only";

import { requireActiveMembership } from "@/lib/auth/dal";
import { createClient } from "@/lib/supabase/server";
import type { Database } from "@/types/database.types";
import type { DatabaseWithPendingOnboarding } from "@/types/pending-database.types";
import { matchesInventoryQuery } from "@/lib/admin/inventory";

type VisitStatus = Database["public"]["Enums"]["visit_status"];
type VisitRow = DatabaseWithPendingOnboarding["public"]["Tables"]["visits"]["Row"];

export type AdminVisit = VisitRow & { visitorName: string; visitorPhone: string | null; hostName: string; hostPhone: string | null; hostAddress: string | null; checkInGateName: string | null; checkOutGateName: string | null; checkedInByName: string | null; checkedOutByName: string | null };

export async function loadAdminVisits(filters: { status?: string; query?: string; from?: string; to?: string; gate?: string; officer?: string } = {}) {
  const context = await requireActiveMembership(["admin"]);
  const supabase = await createClient<DatabaseWithPendingOnboarding>();
  let request = supabase.from("visits").select("*").eq("organization_id", context.organization.id).order("registered_at", { ascending: false }).limit(500);
  if (["expected", "inside", "left"].includes(filters.status ?? "")) request = request.eq("status", filters.status as VisitStatus);
  if (filters.from && /^\d{4}-\d{2}-\d{2}$/.test(filters.from)) request = request.gte("registered_at", `${filters.from}T00:00:00.000Z`);
  if (filters.to && /^\d{4}-\d{2}-\d{2}$/.test(filters.to)) request = request.lt("registered_at", `${filters.to}T23:59:59.999Z`);
  const { data: visits, error } = await request;
  if (error) throw new Error("Unable to load visitor inventory.");
  if (!visits.length) return { context, visits: [] as AdminVisit[] };

  const visitorIds = [...new Set(visits.map((visit) => visit.visitor_id))];
  const hostIds = [...new Set(visits.map((visit) => visit.host_membership_id))];
  const actorIds = [...new Set(visits.flatMap((visit) => [visit.checked_in_by_membership_id, visit.checked_out_by_membership_id]).filter((value): value is string => Boolean(value)))];
  const membershipIds = [...new Set([...hostIds, ...actorIds])];
  const gateIds = [...new Set(visits.flatMap((visit) => [visit.check_in_gate_id, visit.check_out_gate_id]).filter((value): value is string => Boolean(value)))];
  const [{ data: visitors, error: visitorError }, { data: hosts, error: hostError }, { data: gates, error: gateError }] = await Promise.all([
    supabase.from("visitors").select("id, full_name, phone").eq("organization_id", context.organization.id).in("id", visitorIds),
    supabase.from("organization_memberships").select("id, user_id").eq("organization_id", context.organization.id).in("id", membershipIds),
    gateIds.length ? supabase.rpc("list_organization_gates") : Promise.resolve({ data: [], error: null }),
  ]);
  if (visitorError || hostError || gateError) {
    console.error("Admin visitor inventory detail lookup failed", {
      visitors: visitorError ? { code: visitorError.code, message: visitorError.message } : null,
      memberships: hostError ? { code: hostError.code, message: hostError.message } : null,
      gates: gateError ? { code: gateError.code, message: gateError.message } : null,
    });
    throw new Error("Unable to load visitor inventory details.");
  }
  const userIds = hosts.map((host) => host.user_id);
  const { data: profiles, error: profileError } = userIds.length
    ? await supabase.from("user_profiles").select("user_id, full_name, phone, address").in("user_id", userIds)
    : { data: [], error: null };
  if (profileError) throw new Error("Unable to load resident names.");

  const visitorMap = new Map(visitors.map((visitor) => [visitor.id, visitor]));
  const profileMap = new Map(profiles.map((profile) => [profile.user_id, profile]));
  const hostMap = new Map(hosts.map((host) => [host.id, profileMap.get(host.user_id)]));
  const requiredGateIds = new Set(gateIds);
  const gateMap = new Map(gates.filter((gate) => requiredGateIds.has(gate.gate_id)).map((gate) => [gate.gate_id, gate.gate_name]));
  const rows = visits.map((visit) => ({
    ...visit,
    visitorName: visitorMap.get(visit.visitor_id)?.full_name ?? "Unknown visitor",
    visitorPhone: visitorMap.get(visit.visitor_id)?.phone ?? null,
    hostName: hostMap.get(visit.host_membership_id)?.full_name ?? "Organization resident",
    hostPhone: hostMap.get(visit.host_membership_id)?.phone ?? null,
    hostAddress: hostMap.get(visit.host_membership_id)?.address ?? null,
    checkInGateName: visit.check_in_gate_id ? gateMap.get(visit.check_in_gate_id) ?? null : null,
    checkOutGateName: visit.check_out_gate_id ? gateMap.get(visit.check_out_gate_id) ?? null : null,
    checkedInByName: visit.checked_in_by_membership_id ? hostMap.get(visit.checked_in_by_membership_id)?.full_name ?? "Authorized Security" : null,
    checkedOutByName: visit.checked_out_by_membership_id ? hostMap.get(visit.checked_out_by_membership_id)?.full_name ?? "Authorized Security" : null,
  }));
  return {
    context,
    visits: rows.filter((visit) => (!filters.gate || visit.check_in_gate_id === filters.gate || visit.check_out_gate_id === filters.gate)
      && (!filters.officer || visit.checked_in_by_membership_id === filters.officer || visit.checked_out_by_membership_id === filters.officer)
      && matchesInventoryQuery({
      visitReference: visit.visit_reference,
      visitorName: visit.visitorName,
      hostName: visit.hostName,
      purpose: visit.purpose,
    }, filters.query)),
  };
}
