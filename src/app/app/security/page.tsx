import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth/dal";
import { MemberProfileForm } from "@/components/member-profile-form";
import { AppIcon } from "@/components/app-icon";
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
    const profileReady = Boolean(profile?.full_name?.trim() && (profile.phone?.trim() || profile.verified_phone_e164));
    const { data: pendingPhoto } = profile?.profile_photo_path ? await supabase.storage.from("member-profile-photos").createSignedUrl(profile.profile_photo_path, 3600) : { data: null };
    return <main className="content-shell">
      <section className="card">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div><p className="eyebrow">Dashboard</p><h1 className="title">Security dashboard</h1><p className="copy">Complete your profile while your organization reviews your Security access.</p></div>
          <span className={`status-badge ${rejected ? "status-suspended" : "status-expected"}`}>{rejected ? "Request not approved" : "Pending approval"}</span>
        </div>
        {request?.organization_name ? <p className="mt-5 text-sm text-slate-600">Organization: <strong className="text-slate-900">{request.organization_name}</strong></p> : null}
      </section>

      <section className="mt-6 grid gap-4 lg:grid-cols-[1.1fr_.9fr]">
        <article className="card">
          <div className="flex items-start gap-3"><span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-800"><AppIcon name="security" size={23} /></span><div><h2 className="section-heading">Account setup</h2><p className="copy mt-1">Admin can approve you after your required details are available.</p></div></div>
          <div className="mt-5 grid gap-3">
            <SetupCheck complete={Boolean(profile?.full_name?.trim())} label="Full name added" />
            <SetupCheck complete={Boolean(profile?.phone?.trim() || profile?.verified_phone_e164)} label="Phone number verified" />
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

      {profileError || !profile ? <p className="alert-error mt-6">Your profile could not be loaded.</p> : <MemberProfileForm role="security" contactEmail={profile.contact_email} fullName={profile.full_name} phone={profile.phone} verifiedPhone={profile.verified_phone_e164} profilePhotoUrl={pendingPhoto?.signedUrl ?? null} />}
    </main>;
  }

  if (context.membership.role !== "security") redirect("/app");
  let profilePhotoUrl: string | null = null;
  if (profile?.profile_photo_path) {
    const { data } = await supabase.storage.from("member-profile-photos").createSignedUrl(profile.profile_photo_path, 3600);
    profilePhotoUrl = data?.signedUrl ?? null;
  }

  return <main className="content-shell">
    <section className="card security-dashboard-hero">
      <div className="flex items-center gap-4">
        {profilePhotoUrl ? <Image unoptimized src={profilePhotoUrl} alt="Security profile" width={56} height={56} className="size-14 rounded-full object-cover" /> : <span className="flex size-14 items-center justify-center rounded-full bg-emerald-100 text-xl font-black text-emerald-800">{profile?.full_name?.charAt(0) ?? "S"}</span>}
        <div><p className="eyebrow">Dashboard</p><h1 className="title mt-1">Security dashboard</h1></div>
      </div>
      <p className="copy">Manage visitor entry and exit for {context.organization.name}.</p>
      {!profile?.full_name || !profile.phone ? <p className="alert-error mt-5">Add your full name and phone number below.</p> : null}
    </section>
    <section className="security-action-grid mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <Link className="rounded-2xl bg-slate-950 p-6 text-white shadow-lg transition hover:-translate-y-0.5 hover:bg-slate-800" href="/app/security/resident-access"><span className="text-sm font-black tracking-wider text-emerald-300" aria-hidden="true">PASS</span><h2 className="mt-5 text-xl font-bold">Resident access</h2><p className="mt-2 text-sm leading-6 text-slate-300">Verify a temporary resident QR.</p></Link>
      <Link className="card transition hover:-translate-y-0.5 hover:border-emerald-300" href="/app/security/residents"><span className="text-sm font-black tracking-wider text-emerald-700" aria-hidden="true">LOG</span><h2 className="mt-5 text-xl font-bold">Resident records</h2><p className="mt-2 text-sm leading-6 text-slate-500">Restricted entry and exit inventory.</p></Link>
      <Link className="card transition hover:-translate-y-0.5 hover:border-emerald-300" href="/app/security/vehicles"><span className="text-sm font-black tracking-wider text-emerald-700" aria-hidden="true">CAR</span><h2 className="mt-5 text-xl font-bold">Resident vehicles</h2><p className="mt-2 text-sm leading-6 text-slate-500">Physically verify registered vehicles.</p></Link>
      <Link className="rounded-2xl bg-emerald-700 p-6 text-white shadow-lg shadow-emerald-900/10 transition hover:-translate-y-0.5 hover:bg-emerald-800" href="/app/security/scan"><span className="text-3xl" aria-hidden="true">▣</span><h2 className="mt-5 text-xl font-bold">Scan QR</h2><p className="mt-2 text-sm leading-6 text-emerald-50">Check visitors in or out.</p></Link>
      <Link className="card transition hover:-translate-y-0.5 hover:border-emerald-300" href="/app/security/new"><span className="text-3xl" aria-hidden="true">＋</span><h2 className="mt-5 text-xl font-bold">New visitor</h2><p className="mt-2 text-sm leading-6 text-slate-500">Register a walk-in.</p></Link>
      <Link className="card transition hover:-translate-y-0.5 hover:border-emerald-300" href="/app/security/inside"><span className="text-3xl" aria-hidden="true">●</span><h2 className="mt-5 text-xl font-bold">Currently inside</h2><p className="mt-2 text-sm leading-6 text-slate-500">See active visits.</p></Link>
      <Link className="card transition hover:-translate-y-0.5 hover:border-emerald-300" href="/app/security/visits"><span className="text-3xl" aria-hidden="true">☷</span><h2 className="mt-5 text-xl font-bold">Visit history</h2><p className="mt-2 text-sm leading-6 text-slate-500">Expected, inside, and past visits.</p></Link>
      <Link className="card transition hover:-translate-y-0.5 hover:border-emerald-300" href="/app/security/locations"><span className="text-3xl" aria-hidden="true">⌖</span><h2 className="mt-5 text-xl font-bold">Resident locations</h2><p className="mt-2 text-sm leading-6 text-slate-500">Verify addresses before approval.</p></Link>
    </section>
    <section className="card mt-6"><p className="eyebrow">Personal details</p><h2 className="section-heading mt-2">Your profile</h2><p className="copy">Update your name, contact email, verified phone, or private profile photo.</p><Link className="button-secondary mt-5 inline-block" href="/app/security/profile">Manage personal details</Link></section>
    <aside className="mt-6 rounded-2xl border border-amber-200 bg-amber-50 p-5 text-sm leading-6 text-amber-950"><strong>Gate reminder:</strong> Confirm the person physically before recording entry.</aside>
  </main>;
}

function SetupCheck({ complete, label }: { complete: boolean; label: string }) {
  return <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3"><span className={`flex size-7 items-center justify-center rounded-full text-sm font-black ${complete ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-900"}`}>{complete ? "✓" : "•"}</span><span className="font-semibold text-slate-800">{label}</span></div>;
}

function LockedFeature({ icon, label }: { icon: "gate" | "visitors" | "resident-access"; label: string }) {
  return <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3"><AppIcon className="text-slate-500" name={icon} size={20} /><span>{label}</span><span className="ml-auto text-xs font-bold uppercase tracking-wide text-amber-800">Locked</span></div>;
}
