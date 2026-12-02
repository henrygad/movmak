import { requireActiveMembership } from "@/lib/auth/dal";
import { createClient } from "@/lib/supabase/server";
import type { DatabaseWithPendingOnboarding } from "@/types/pending-database.types";
import { ResidentAccessPanel } from "./resident-access-panel";

export default async function ResidentAccessPage() {
  await requireActiveMembership(["security"]);
  const supabase = await createClient<DatabaseWithPendingOnboarding>();
  const { data: gates, error } = await supabase.rpc("list_organization_gates");
  if (error) throw new Error("Unable to load organization gates.");
  return <main className="content-shell"><ResidentAccessPanel gates={gates.filter((gate) => gate.is_active)} /></main>;
}
