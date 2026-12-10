import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth/dal";
import { OnboardingForm } from "./onboarding-form";
import { logout } from "@/app/login/actions";
import { accountTypeFromMetadata, workspacePathForRole } from "@/lib/auth/signup-flow";
import { createClient } from "@/lib/supabase/server";
import type { DatabaseWithPendingOnboarding } from "@/types/pending-database.types";
import { phoneNumbersMatch } from "@/lib/phones/normalize";

export default async function OnboardingPage() {
  const context = await requireUser();
  if (context.kind === "active") redirect("/app");
  if (context.kind === "inactive") redirect("/access-inactive");
  const accountType = accountTypeFromMetadata(context.user.user_metadata);
  if (accountType === "host" || accountType === "security") redirect(workspacePathForRole(accountType));
  const supabase = await createClient<DatabaseWithPendingOnboarding>();
  const { data: profile } = await supabase.from("user_profiles")
    .select("full_name, verified_phone_e164").eq("user_id", context.user.id).maybeSingle();
  const profilePhone = profile?.verified_phone_e164 ?? null;
  const verifiedPhone = context.user.phone_confirmed_at
    && context.user.phone
    && profilePhone
    && phoneNumbersMatch(context.user.phone, profilePhone)
    ? profilePhone
    : null;

  return (
    <main className="page-shell">
      <section className="card w-full max-w-lg" aria-labelledby="onboarding-title">
        <p className="eyebrow">Organization setup</p>
        <h1 id="onboarding-title" className="title">Create your organization</h1>
        <p className="copy">You will become its first administrator. This action is recorded for accountability.</p>
        <OnboardingForm fullName={profile?.full_name ?? null} verifiedPhone={verifiedPhone} />
        <form action={logout} className="mt-6 text-center"><button className="link-button" type="submit">Sign out</button></form>
      </section>
    </main>
  );
}
