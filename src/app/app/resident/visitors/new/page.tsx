import { randomUUID } from "node:crypto";
import { requireActiveMembership } from "@/lib/auth/dal";
import { ResidentVisitForm } from "./visit-form";
import { createClient } from "@/lib/supabase/server";
import type { DatabaseWithPendingOnboarding } from "@/types/pending-database.types";
export default async function NewResidentVisitPage() { await requireActiveMembership(["host"]); const supabase = await createClient<DatabaseWithPendingOnboarding>(); const { data } = await supabase.rpc("get_organization_policies"); const policy = data?.[0]; return <main className="content-shell"><section className="card"><p className="eyebrow">Resident visitor</p><h1 className="title">Create an expected visit</h1><p className="copy">Register the visitor yourself, then send them the QR for Security to scan at arrival.</p></section><ResidentVisitForm idempotencyKey={randomUUID()} allowedPurposes={policy?.allowed_visitor_purposes ?? []} maxAllowedCompanions={policy?.max_visitor_companions ?? 9} /></main>; }
