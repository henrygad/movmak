import { requireActiveMembership } from "@/lib/auth/dal";
import { createClient } from "@/lib/supabase/server";
import type { DatabaseWithPendingOnboarding } from "@/types/pending-database.types";
import { UnifiedScanPanel } from "./unified-scan-panel";

export default async function ScanPage() {
  await requireActiveMembership(["security"]);
  const supabase = await createClient<DatabaseWithPendingOnboarding>();
  const { data, error } = await supabase.rpc("list_organization_gates");
  if (error) throw new Error("Unable to load organization gates.");
  const gates = (data ?? []).filter((gate) => gate.is_active);
  return <UnifiedScanPanel gates={gates} />;
}
