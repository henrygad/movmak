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
  return <main className="content-shell"><section className="admin-page-heading"><div><p className="eyebrow">Administrator profile</p><h1 className="title">Contact details</h1><p className="copy">Change the email and phone people use to contact you. These are separate from your authentication details.</p></div><span className="admin-heading-icon hidden sm:grid"><Contact className="size-7" /></span></section><AdministratorContactForm email={profile.contact_email} phone={profile.phone} /></main>;
}
