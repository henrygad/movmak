import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth/dal";
import { accountTypeFromMetadata } from "@/lib/auth/signup-flow";
import { createClient } from "@/lib/supabase/server";
import type { DatabaseWithPendingOnboarding } from "@/types/pending-database.types";
import { MemberProfileForm } from "@/components/member-profile-form";
import { BackLink } from "@/components/back-link";

export default async function SecurityProfilePage() {
  const context = await requireUser();
  if (context.kind === "inactive") redirect("/access-inactive");
  if (context.kind === "active" && context.membership.role !== "security") redirect("/app");
  if (context.kind === "no_membership" && accountTypeFromMetadata(context.user.user_metadata) !== "security") redirect("/app");
  const supabase = await createClient<DatabaseWithPendingOnboarding>();
  const { data: profile, error } = await supabase.from("user_profiles").select("full_name, contact_email, phone, verified_phone_e164, profile_photo_path").eq("user_id", context.user.id).single();
  if (error) throw new Error("Unable to load personal details.");
  const { data: signedPhoto } = profile.profile_photo_path ? await supabase.storage.from("member-profile-photos").createSignedUrl(profile.profile_photo_path, 3600) : { data: null };
  return <main className="content-shell"><BackLink className="mb-5" href="/app/security" label="Back to gate desk" /><section className="workspace-page-label"><h1 className="section-heading">Personal details</h1><p className="copy">Update your contact information. Phone changes still require OTP verification.</p></section><MemberProfileForm role="security" contactEmail={profile.contact_email} fullName={profile.full_name} phone={profile.phone} verifiedPhone={profile.verified_phone_e164} profilePhotoUrl={signedPhoto?.signedUrl ?? null} /></main>;
}
