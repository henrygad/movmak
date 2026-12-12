import { loadAdminVisits } from "@/lib/admin/visits";

function cell(value: string | number | null) {
  const text = value === null ? "" : String(value);
  return `"${text.replaceAll('"', '""')}"`;
}

export async function GET(request: Request) {
  const search = new URL(request.url).searchParams;
  const { visits } = await loadAdminVisits({
    status: search.get("status") ?? undefined, from: search.get("from") ?? undefined,
    to: search.get("to") ?? undefined, gate: search.get("gate") ?? undefined,
    officer: search.get("officer") ?? undefined, query: search.get("query") ?? undefined,
  });
  const header = ["Visit ID", "Visitor", "Visitor phone", "Resident", "Purpose", "People", "Status", "Entry gate", "Entry time", "Entry officer", "Exit gate", "Exit time", "Exit officer"];
  const rows = visits.map((visit) => [visit.visit_reference, visit.visitorName, visit.visitorPhone, visit.hostName, visit.purpose, visit.group_size, visit.status, visit.checkInGateName, visit.checked_in_at, visit.checkedInByName, visit.checkOutGateName, visit.checked_out_at, visit.checkedOutByName]);
  const csv = [header, ...rows].map((row) => row.map(cell).join(",")).join("\r\n");
  return new Response(`\uFEFF${csv}`, { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="movmak-visitor-report-${new Date().toISOString().slice(0, 10)}.csv"`, "Cache-Control": "private, no-store" } });
}
