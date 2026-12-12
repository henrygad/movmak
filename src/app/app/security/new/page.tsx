import { requireActiveMembership } from "@/lib/auth/dal";
import { createClient } from "@/lib/supabase/server";
import type { DatabaseWithPendingOnboarding } from "@/types/pending-database.types";
import { NewVisitorForm } from "./new-visitor-form";
import { randomUUID } from "node:crypto";
import { BackLink } from "@/components/back-link";

export default async function NewVisitorPage() {
  await requireActiveMembership(["security"]);
  const supabase = await createClient<DatabaseWithPendingOnboarding>();
  const [{ data: hosts, error }, { data: gateData, error: gateError }] = await Promise.all([
    supabase.rpc("list_active_hosts"),
    supabase.rpc("list_organization_gates"),
  ]);
  if (error || gateError) throw new Error("Unable to load gate registration details.");
  const gates = (gateData ?? []).filter((gate) => gate.is_active);
  return <main className="content-shell"><BackLink className="mb-5" href="/app/security" label="Back to gate desk" /><NewVisitorForm hosts={hosts ?? []} gates={gates} idempotencyKey={randomUUID()} /></main>;
}
