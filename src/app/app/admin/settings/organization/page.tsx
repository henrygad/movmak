import { AlertTriangle, Settings2, ShieldCheck } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { requireActiveMembership } from "@/lib/auth/dal";
import { createClient } from "@/lib/supabase/server";
import type { DatabaseWithPendingOnboarding } from "@/types/pending-database.types";
import { OrganizationSettingsForm } from "../settings-form";

export default async function OrganizationSettingsPage({ searchParams }: { searchParams: Promise<{ logo?: string; address?: string }> }) {
  const notices = await searchParams;
  const context = await requireActiveMembership(["admin"]);
  const supabase = await createClient<DatabaseWithPendingOnboarding>();
  const { data: organization, error } = await supabase.from("organizations").select("name, logo_url, website_url, physical_address, address_country, address_state, address_lga, address_street, address_additional").eq("id", context.organization.id).single();
  if (error) throw new Error("Unable to load organization settings.");
  const profileComplete = Boolean(organization.logo_url && organization.website_url && organization.physical_address);
  return <main className="content-shell"><section className="admin-page-heading"><div><p className="eyebrow">Organization identity</p><h1 className="title">Organization settings</h1><p className="copy">Changes appear across administrator, resident, Security and visitor screens.</p></div><div className="hidden items-center gap-3 sm:flex"><span className={`status-badge ${profileComplete ? "status-active" : "status-expected"}`}>{profileComplete ? "Profile complete" : "Action required"}</span><span className="admin-heading-icon"><Settings2 className="size-7" /></span></div></section>{notices.logo ? <Alert className="mt-6 border-red-300/35 bg-red-950/35 text-red-100" variant="destructive"><AlertTriangle /><AlertTitle>Logo needs attention</AlertTitle><AlertDescription className="text-red-100/80">Upload the logo again below.</AlertDescription></Alert> : null}{notices.address ? <Alert className="mt-6 border-amber-300/35 bg-amber-950/30 text-amber-100"><AlertTriangle /><AlertTitle>Complete the structured address</AlertTitle><AlertDescription className="text-amber-100/75">Save the organization address below.</AlertDescription></Alert> : null}{!organization.physical_address ? <Alert className="mt-6 border-amber-300/35 bg-amber-950/30 text-amber-100"><ShieldCheck /><AlertTitle>Add the physical address</AlertTitle><AlertDescription className="text-amber-100/75">New residents cannot apply until this address is saved.</AlertDescription></Alert> : null}<OrganizationSettingsForm organizationName={organization.name} logoUrl={organization.logo_url} website={organization.website_url} address={{ country: organization.address_country ?? "Nigeria", state: organization.address_state ?? "", lga: organization.address_lga ?? "", street: organization.address_street ?? organization.physical_address ?? "", additional: organization.address_additional ?? "" }} /></main>;
}
