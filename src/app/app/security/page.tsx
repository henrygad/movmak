import Link from "next/link";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth/dal";
import { MemberProfileForm } from "@/components/member-profile-form";
import { AppIcon, type AppIconName } from "@/components/app-icon";
import { getMyJoinRequest } from "@/lib/auth/join-status";
import { accountTypeFromMetadata } from "@/lib/auth/signup-flow";
import { recoverJoinIntentPath } from "@/lib/auth/join-intent";
import { createClient } from "@/lib/supabase/server";
import type { DatabaseWithPendingOnboarding } from "@/types/pending-database.types";

export default async function SecurityAccessPage() {
  const context = await requireUser();
  if (context.kind === "inactive") redirect("/access-inactive");
  const supabase = await createClient<DatabaseWithPendingOnboarding>();
  const { data: profile, error: profileError } = await supabase.from("user_profiles")
    .select("full_name, contact_email, phone, verified_phone_e164, profile_photo_path")
    .eq("user_id", context.user.id)
    .maybeSingle();

  if (context.kind === "no_membership") {
    const accountType = accountTypeFromMetadata(context.user.user_metadata);
    if (accountType !== "security") redirect(accountType === "host" ? "/app/resident" : "/onboarding");
    const request = await getMyJoinRequest();
    const recoveryPath = request ? null : recoverJoinIntentPath(context.user.user_metadata);
    if (recoveryPath) redirect(recoveryPath);
    const rejected = request?.request_status === "rejected";
    const profileReady = Boolean(profile?.full_name?.trim());
    const { data: pendingPhoto } = profile?.profile_photo_path ? await supabase.storage.from("member-profile-photos").createSignedUrl(profile.profile_photo_path, 3600) : { data: null };
    return <main className="content-shell">
      <section className="workspace-page-label">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <h1 className="section-heading">{profileReady && request?.request_status === "pending" ? "Your application is pending" : "Complete your profile"}</h1>
          <span className={`status-badge ${rejected ? "status-suspended" : "status-expected"}`}>{rejected ? "Request not approved" : "Pending approval"}</span>
        </div>
        {request?.organization_name ? <p className="text-sm text-slate-600">Applying to <strong className="text-slate-900">{request.organization_name}</strong></p> : null}
      </section>
      {profileError || !profile ? <p className="alert-error mt-6">Your profile could not be loaded.</p> : <MemberProfileForm role="security" contactEmail={profile.contact_email} fullName={profile.full_name} phone={profile.phone} verifiedPhone={profile.verified_phone_e164} profilePhotoUrl={pendingPhoto?.signedUrl ?? null} />}

      <section className="mt-6 grid gap-4 lg:grid-cols-[1.1fr_.9fr]">
        <article className="card">
          <div className="flex items-start gap-3"><span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-800"><AppIcon name="security" size={23} /></span><div><h2 className="section-heading">Account setup</h2><p className="copy mt-1">Admin can approve you after your required details are available.</p></div></div>
          <div className="mt-5 grid gap-3">
            <SetupCheck complete={Boolean(profile?.full_name?.trim())} label="Full name added" />

            <SetupCheck complete={profileReady && request?.request_status === "pending"} label="Ready for administrator review" />
          </div>
        </article>
        <article className="card">
          <p className="eyebrow">Locked until approval</p>
          <h2 className="section-heading mt-2">Security operations</h2>
          <div className="mt-5 grid gap-3 text-sm text-slate-600">
            <LockedFeature icon="gate" label="Scan visitor and resident QR codes" />
            <LockedFeature icon="visitors" label="View visitor activity and people inside" />
            <LockedFeature icon="resident-access" label="Verify or approve resident details" />
          </div>
        </article>
      </section>

    </main>;
  }

  if (context.membership.role !== "security") redirect("/app");
  return <main className="content-shell">
    <h1 className="sr-only">Gate desk</h1>
    <section className="grid grid-cols-2 gap-3 xl:grid-cols-4" aria-label="Gate actions">
      <Link className="col-span-2 rounded-2xl bg-emerald-700 p-4 text-white shadow-sm transition hover:bg-emerald-800 sm:col-span-1 sm:p-5" href="/app/security/scan">
        <div className="flex items-center gap-3"><AppIcon name="gate" size={24} /><h2 className="text-lg font-bold">Scan visitor pass</h2></div>
        <p className="mt-1 text-sm text-emerald-50">Check visitors in or out.</p>
      </Link>
      <Link className="col-span-2 rounded-2xl border border-stone-200 bg-white/80 p-4 text-slate-900 shadow-sm transition hover:border-emerald-300 hover:bg-white sm:col-span-1 sm:p-5" href="/app/security/resident-access">
        <div className="flex items-center gap-3"><AppIcon name="resident-access" size={24} /><h2 className="text-lg font-bold">Scan resident pass</h2></div>
        <p className="mt-1 text-sm text-slate-700">Record a resident’s entry or exit.</p>
      </Link>
      <DeskLink href="/app/security/new" icon="user-plus" label="Register a walk-in" />
      <DeskLink href="/app/security/inside" icon="inside" label="Visitors inside" />
    </section>
    <section className="mt-5 grid gap-3 sm:grid-cols-2" aria-labelledby="gate-records-heading">
      <h2 className="text-sm font-bold text-slate-700 sm:col-span-2" id="gate-records-heading">Verifications and records</h2>
      <DeskLink href="/app/security/locations" icon="members" label="Verify resident locations" />
      <DeskLink href="/app/security/vehicles" icon="vehicles" label="Verify resident vehicles" />
      <DeskLink href="/app/security/visits" icon="visitors" label="Visit history" />
      <DeskLink href="/app/security/residents" icon="audit" label="Resident entry and exit records" />
    </section>
  </main>;
}

function DeskLink({ href, icon, label }: { href: string; icon: AppIconName; label: string }) {
  return (
    <Link className="flex min-h-14 min-w-0 items-center gap-3 rounded-xl border border-stone-200 bg-white/80 p-3 text-sm font-semibold text-slate-900 transition hover:border-emerald-300 hover:bg-white" href={href}>
      <AppIcon className="shrink-0 text-emerald-800" name={icon} size={21} />
      <span className="flex-1">{label}</span>
      <AppIcon className="shrink-0 text-slate-500" name="arrow-right" size={16} />
    </Link>
  );
}

function SetupCheck({ complete, label }: { complete: boolean; label: string }) {
  return <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3"><span className={`flex size-7 items-center justify-center rounded-full text-sm font-black ${complete ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-900"}`}>{complete ? "✓" : "•"}</span><span className="font-semibold text-slate-800">{label}</span></div>;
}

function LockedFeature({ icon, label }: { icon: "gate" | "visitors" | "resident-access"; label: string }) {
  return <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3"><AppIcon className="text-slate-500" name={icon} size={20} /><span>{label}</span><span className="ml-auto text-xs font-bold uppercase tracking-wide text-amber-800">Locked</span></div>;
}
