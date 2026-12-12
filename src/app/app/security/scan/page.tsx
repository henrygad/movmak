import { requireActiveMembership } from "@/lib/auth/dal";
import { ScanPanel } from "./scan-panel";
import { createClient } from "@/lib/supabase/server";
import type { DatabaseWithPendingOnboarding } from "@/types/pending-database.types";
import { BackLink } from "@/components/back-link";

export default async function ScanPage() {
  await requireActiveMembership(["security"]);
  const supabase = await createClient<DatabaseWithPendingOnboarding>();
  const { data, error } = await supabase.rpc("list_organization_gates");
  if (error) throw new Error("Unable to load organization gates.");
  const gates = (data ?? []).filter((gate) => gate.is_active);
  return <main className="content-shell"><BackLink className="mb-5" href="/app/security" label="Back to gate desk" /><ScanPanel gates={gates} /></main>;
}
