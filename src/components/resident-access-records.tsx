import { ResidentAccessCorrectionForm } from "./resident-access-correction-form";

type InventoryItem = {
  resident_membership_id: string;
  resident_name: string;
  member_kind: string;
  resident_address: string;
  recorded_entry_at: string;
  gate_name: string;
};

type HistoryItem = {
  access_event_id: string;
  resident_membership_id: string;
  resident_name: string;
  member_kind: string;
  resident_address: string;
  direction: string;
  gate_name: string;
  recorded_by_name: string;
  occurred_at: string;
  review_note: string | null;
  possible_restriction_match: boolean;
  corrects_event_id: string | null;
};

export function ResidentAccessRecords({
  inventory,
  history,
  timezone,
}: {
  inventory: InventoryItem[];
  history: HistoryItem[];
  timezone: string;
}) {
  const format = (value: string) => new Intl.DateTimeFormat("en-NG", {
    dateStyle: "medium", timeStyle: "short", timeZone: timezone,
  }).format(new Date(value));

  return (
    <>
      <section className="card mt-6">
        <p className="eyebrow">Restricted inventory</p>
        <h2 className="section-heading mt-2">Residents recorded inside</h2>
        <p className="copy">This is the latest recorded movement, not proof of a person&apos;s physical location. Residents cannot access this inventory.</p>
        <div className="mt-5 grid gap-3">
          {inventory.map((item) => (
            <article className="rounded-xl border border-slate-200 p-4" key={item.resident_membership_id}>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div><h3 className="font-bold">{item.resident_name}</h3><p className="mt-1 text-sm text-slate-600">{item.resident_address} &middot; {item.member_kind === "primary" ? "Primary resident" : "Family member"}</p></div>
                <span className="status-badge status-inside">Recorded inside</span>
              </div>
              <p className="mt-3 text-xs text-slate-500">Entry recorded {format(item.recorded_entry_at)} at {item.gate_name}</p>
            </article>
          ))}
          {!inventory.length ? <p className="text-sm text-slate-600">No residents are currently recorded inside.</p> : null}
        </div>
      </section>
      <section className="card mt-6">
        <p className="eyebrow">Append-only history</p>
        <h2 className="section-heading mt-2">Recent resident gate activity</h2>
        <div className="mt-5 grid gap-3">
          {history.map((event, index) => {
            const latestForResident = (event.direction === "entry" || event.direction === "exit")
              && history.findIndex((candidate) => candidate.resident_membership_id === event.resident_membership_id
                && (candidate.direction === "entry" || candidate.direction === "exit")) === index;
            return (
              <article className="rounded-xl border border-slate-200 p-4" key={event.access_event_id}>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div><h3 className="font-bold">{event.resident_name}</h3><p className="mt-1 text-sm text-slate-600">{event.resident_address}</p></div>
                  <span className={`status-badge ${event.direction === "entry" ? "status-inside" : event.direction === "denied" ? "status-suspended" : "status-left"}`}>{event.corrects_event_id ? "Corrected to " : ""}{event.direction}</span>
                </div>
                <p className="mt-3 text-xs text-slate-500">{format(event.occurred_at)} at {event.gate_name} &middot; Recorded by {event.recorded_by_name}</p>
                {event.review_note ? <p className="mt-3 text-sm text-slate-700">Review note: {event.review_note}</p> : null}
                {event.possible_restriction_match ? <p className="mt-3 text-sm font-semibold text-red-800">A possible restriction match was reviewed.</p> : null}
                {latestForResident && !event.corrects_event_id ? <ResidentAccessCorrectionForm eventId={event.access_event_id} currentDirection={event.direction as "entry" | "exit"} /> : null}
              </article>
            );
          })}
          {!history.length ? <p className="text-sm text-slate-600">No resident gate activity has been recorded.</p> : null}
        </div>
      </section>
    </>
  );
}
