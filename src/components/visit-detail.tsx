import type { ReactNode } from "react";

type VisitDetailRecord = {
  checked_in_at: string | null;
  checked_in_by_name: string | null;
  checked_out_at: string | null;
  checked_out_by_name: string | null;
  entry_method: string;
  group_size: number;
  host_address: string | null;
  host_name: string;
  host_occupancy_type: string | null;
  host_phone: string | null;
  purpose: string;
  registered_at: string;
  visit_reference: string;
  visit_status: string;
  visitor_name: string;
  visitor_phone: string | null;
  check_in_gate_name: string | null;
  check_out_gate_name: string | null;
};

export function VisitDetail({ visit, timezone }: { visit: VisitDetailRecord; timezone: string }) {
  const format = (value: string | null) => value
    ? new Intl.DateTimeFormat("en-NG", { dateStyle: "medium", timeStyle: "short", timeZone: timezone }).format(new Date(value))
    : "Not recorded";

  return (
    <section className="card mt-3">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold [overflow-wrap:anywhere]">{visit.visitor_name}</h1>
          <p className="mt-1 font-mono text-sm text-slate-500">{visit.visit_reference}</p>
        </div>
        <span className={`status-badge status-${visit.visit_status} capitalize`}>{visit.visit_status.replaceAll("_", " ")}</span>
      </div>
      <div className="mt-5 grid gap-4 md:grid-cols-2">
      <DetailGroup title="Visitor details">
        <Detail label="Visitor phone" value={visit.visitor_phone ?? "Not provided"} />
        <Detail label="Purpose" value={visit.purpose} />
        <Detail label="Companions" value={`${Math.max(0, visit.group_size - 1)} (${visit.group_size} total people)`} />
        <Detail label="Registration method" value={visit.entry_method.replaceAll("_", " ")} />
      </DetailGroup>
      <DetailGroup title="Resident details">
        <Detail label="Name" value={visit.host_name} />
        <Detail label="Phone" value={visit.host_phone ?? "Not provided"} />
        <Detail label="House or unit" value={visit.host_address ?? "Not provided"} />
        <Detail label="Occupancy" value={visit.host_occupancy_type?.replaceAll("_", " ") ?? "Not provided"} />
      </DetailGroup>
      <DetailGroup title="Security staff">
        <Detail label="Checked in by" value={visit.checked_in_by_name ?? "Not recorded"} />
        <Detail label="Checked out by" value={visit.checked_out_by_name ?? "Not recorded"} />
      </DetailGroup>
      <DetailGroup title="Entry and exit">
        <Detail label="Registered" value={format(visit.registered_at)} />
        <Detail label="Checked in" value={format(visit.checked_in_at)} />
        <Detail label="Entry gate" value={visit.check_in_gate_name ?? "Not recorded"} />
        <Detail label="Checked out" value={format(visit.checked_out_at)} />
        <Detail label="Exit gate" value={visit.check_out_gate_name ?? "Not recorded"} />
      </DetailGroup>
      </div>
    </section>
  );
}

function DetailGroup({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="min-w-0 rounded-xl border border-slate-200 bg-white/70 p-4 text-slate-950">
      <h2 className="border-b border-slate-200 pb-2 font-semibold">{title}</h2>
      <dl className="mt-3 grid gap-x-4 gap-y-3 sm:grid-cols-2">{children}</dl>
    </section>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  return <div className="min-w-0"><dt className="text-sm text-slate-600">{label}</dt><dd className="mt-0.5 font-medium text-slate-900 [overflow-wrap:anywhere]">{value}</dd></div>;
}
