import { BackLink } from "@/components/back-link";
import { ResidentAccessRecords } from "@/components/resident-access-records";
import { requireActiveMembership } from "@/lib/auth/dal";
import { createClient } from "@/lib/supabase/server";
import type { DatabaseWithPendingOnboarding } from "@/types/pending-database.types";

export default async function SecurityResidentInventoryPage() {
  const context = await requireActiveMembership(["security"]);
  const supabase = await createClient<DatabaseWithPendingOnboarding>();
  const [inventoryResult, historyResult] = await Promise.all([
    supabase.rpc("list_resident_access_inventory"),
    supabase.rpc("list_resident_access_history", { p_limit: 250 }),
  ]);
  if (inventoryResult.error || historyResult.error) throw new Error("Unable to load resident access records.");
  return (
    <main className="content-shell"><BackLink className="mb-5" href="/app/security" label="Back to gate desk" />
      <section className="workspace-page-label">
        <h1 className="section-heading">Resident access records</h1>
        <p className="copy">Review recorded resident movement and append corrections without deleting the original event.</p>
      </section>
      <ResidentAccessRecords inventory={inventoryResult.data} history={historyResult.data} timezone={context.organization.timezone} />
    </main>
  );
}
