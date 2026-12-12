import { SlidersHorizontal } from "lucide-react";
import { requireActiveMembership } from "@/lib/auth/dal";
import { createClient } from "@/lib/supabase/server";
import type { DatabaseWithPendingOnboarding } from "@/types/pending-database.types";
import { PolicyForm } from "./policy-form";

export default async function PoliciesPage() {
  await requireActiveMembership(["admin"]);
  const supabase = await createClient<DatabaseWithPendingOnboarding>();
  const { data, error } = await supabase.rpc("get_organization_policies");
  if (error || !data[0]) throw new Error("Unable to load organization policies.");
  return <main className="content-shell"><section className="admin-page-heading"><div><p className="eyebrow">Organization operations</p><h1 className="title">Policies</h1><p className="copy">Control visitor rules and operating information without weakening Movmak security.</p></div><span className="admin-heading-icon hidden sm:grid"><SlidersHorizontal className="size-7" /></span></section><PolicyForm policy={data[0]} /></main>;
}
