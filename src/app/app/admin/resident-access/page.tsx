import { ResidentAccessRecords } from "@/components/resident-access-records";
import { requireActiveMembership } from "@/lib/auth/dal";
import { createClient } from "@/lib/supabase/server";
import type { DatabaseWithPendingOnboarding } from "@/types/pending-database.types";
import { GateForm } from "./gate-form";

export default async function AdminResidentAccessPage() {
  const context = await requireActiveMembership(["admin"]);
  const supabase = await createClient<DatabaseWithPendingOnboarding>();
  const [inventoryResult, historyResult, gateResult] = await Promise.all([
    supabase.rpc("list_resident_access_inventory"),
    supabase.rpc("list_resident_access_history", { p_limit: 250 }),
    supabase.rpc("list_organization_gates"),
  ]);
  if (inventoryResult.error || historyResult.error || gateResult.error) {
    throw new Error("Unable to load resident access administration.");
  }
  return (
    <main className="content-shell">
      <section className="card">
        <p className="eyebrow">Administrator only</p>
        <h1 className="title">Resident access</h1>
        <p className="copy">Manage gate locations and review restricted resident movement records. Residents cannot access this inventory.</p>
      </section>
      <section className="card mt-6">
        <p className="eyebrow">Gate configuration</p>
        <h2 className="section-heading mt-2">Organization gates</h2>
        <p className="copy">Every resident movement records the gate used. At least one gate must remain active.</p>
        <div className="mt-5 grid gap-3">{gateResult.data.map((gate) => <GateForm gate={gate} key={gate.gate_id} />)}</div>
        <GateForm />
      </section>
      <ResidentAccessRecords inventory={inventoryResult.data} history={historyResult.data} timezone={context.organization.timezone} />
    </main>
  );
}
