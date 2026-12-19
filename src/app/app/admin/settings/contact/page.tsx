import { Contact } from "lucide-react";
import { requireActiveMembership } from "@/lib/auth/dal";
import { createClient } from "@/lib/supabase/server";
import type { DatabaseWithPendingOnboarding } from "@/types/pending-database.types";
import { AdministratorContactForm } from "./contact-form";

export default async function ContactSettingsPage() {
  const context = await requireActiveMembership(["admin"]);
  const supabase = await createClient<DatabaseWithPendingOnboarding>();
  const { data: profile, error } = await supabase.from("user_profiles").select("contact_email, phone").eq("user_id", context.user.id).single();
  if (error) throw new Error("Unable to load administrator contact details.");
  return <main className="content-shell"><section className="workspace-page-label"><div><h1 className="section-heading">Contact details</h1><p className="copy">Set the public email and phone people can use to contact the administrator. These do not change your sign-in details.</p></div><span className="admin-heading-icon hidden sm:grid"><Contact className="size-7" /></span></section><AdministratorContactForm email={profile.contact_email} phone={profile.phone} /></main>;
}
