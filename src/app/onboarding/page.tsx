import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth/dal";
import { OnboardingForm } from "./onboarding-form";
import { logout } from "@/app/login/actions";
import { accountTypeFromMetadata, workspacePathForRole } from "@/lib/auth/signup-flow";
import { createClient } from "@/lib/supabase/server";
import type { DatabaseWithPendingOnboarding } from "@/types/pending-database.types";
import { phoneNumbersMatch } from "@/lib/phones/normalize";
import { noIndexMetadata } from "@/lib/seo";

export const metadata = noIndexMetadata;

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
    <main className="min-h-screen bg-[radial-gradient(circle_at_top_left,_#d8f7e8,_transparent_32rem),linear-gradient(145deg,_#f8fafc,_#eef5f2)] px-4 py-8 sm:px-8 sm:py-12">
      <section className="mx-auto w-full max-w-5xl" aria-labelledby="onboarding-title">
        <header className="rounded-3xl border border-white/70 bg-white/80 p-6 shadow-[0_22px_65px_-40px_rgba(4,66,48,0.45)] backdrop-blur-xl sm:p-8"><p className="eyebrow">Organization setup</p><h1 id="onboarding-title" className="title">Create your organization</h1><p className="copy">Set up the trusted identity and physical location your residents, visitors and Security will use.</p></header>
        <OnboardingForm fullName={profile?.full_name ?? null} verifiedPhone={verifiedPhone} />
        <form action={logout} className="mt-6 text-center"><button className="link-button" type="submit">Sign out</button></form>
      </section>
    </main>
  );
}
