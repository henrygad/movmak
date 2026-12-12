import Image from "next/image";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth/dal";
import { emptyHostCredentialState, readCurrentHostCredentials } from "@/lib/host/current-credentials";
import { createClient } from "@/lib/supabase/server";
import { PendingWorkspace } from "@/components/pending-workspace";
import { getMyJoinRequest } from "@/lib/auth/join-status";
import { accountTypeFromMetadata } from "@/lib/auth/signup-flow";
import { CredentialPanel } from "./credential-panel";
import { MemberProfileForm } from "@/components/member-profile-form";
import { ResidenceDetailsForm } from "@/components/residence-details-form";
import Link from "next/link";
import type { DatabaseWithPendingOnboarding } from "@/types/pending-database.types";
import { recoverJoinIntentPath } from "@/lib/auth/join-intent";
import { markAllNotificationsRead, markNotificationRead } from "./notification-actions";
import { ResidentPassPanel } from "@/app/app/resident/resident-pass-panel";

export async function ResidentAccessPage() {
  const context = await requireUser();
  if (context.kind === "inactive") redirect("/access-inactive");
  const supabase = await createClient<DatabaseWithPendingOnboarding>();
  if (context.kind === "no_membership") {
    const accountType = accountTypeFromMetadata(context.user.user_metadata);
    if (accountType !== "host") redirect(accountType === "security" ? "/app/security" : "/onboarding");
    const request = await getMyJoinRequest();
    const recoveryPath = request ? null : recoverJoinIntentPath(context.user.user_metadata);
    if (recoveryPath) redirect(recoveryPath);
    const { data: profile, error: profileError } = await supabase.from("user_profiles")
      .select("full_name, contact_email, phone, verified_phone_e164, address, occupancy_type, property_status, resident_status, area_zone, house_number, flat_unit")
      .eq("user_id", context.user.id)
      .maybeSingle();
    return <PendingWorkspace role="host" request={request}>
      {profileError || !profile ? <p className="alert-error mt-6">Your profile could not be loaded.</p> : <><MemberProfileForm role="host" contactEmail={profile.contact_email} fullName={profile.full_name} phone={profile.phone} verifiedPhone={profile.verified_phone_e164} /><ResidenceDetailsForm residentStatus={profile.resident_status} occupancyType={profile.occupancy_type} areaZone={profile.area_zone} houseNumber={profile.house_number} flatUnit={profile.flat_unit} legacyAddress={profile.address} /></>}
    </PendingWorkspace>;
  }
  if (context.membership.role !== "host") redirect("/app");
  const serverSecret = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const profilePromise = supabase.from("user_profiles")
    .select("full_name, contact_email, phone, verified_phone_e164, address, occupancy_type, property_status, resident_status, area_zone, house_number, flat_unit").eq("user_id", context.user.id).maybeSingle();
  const verificationPromise = supabase.from("organization_memberships")
    .select("location_verified_at").eq("id", context.membership.id).maybeSingle();
  const credentialPromise = serverSecret
    ? readCurrentHostCredentials({ userId: context.user.id, membershipId: context.membership.id, organizationId: context.organization.id }, serverSecret)
      .then((value) => value ?? emptyHostCredentialState)
      .catch(() => ({ ...emptyHostCredentialState, error: "Current credentials could not be checked. Please retry." }))
    : { ...emptyHostCredentialState, error: "Credential generation is not configured." };
  const notificationsPromise = supabase.from("resident_notifications")
    .select("id, event_type, message, read_at, created_at")
    .eq("resident_membership_id", context.membership.id).order("created_at", { ascending: false }).limit(10);
  const policyPromise = supabase.rpc("get_organization_policies");
  const [{ data: profile, error: profileError }, { data: verification }, initialState, { data: notifications }, { data: policyData }] = await Promise.all([
    profilePromise,
    verificationPromise,
    credentialPromise,
    notificationsPromise,
    policyPromise,
  ]);
  const policy = policyData?.[0];
  const logoUrl = context.organization.logo_url?.startsWith("https://") ? context.organization.logo_url : null;
  const unreadNotifications = notifications?.filter((notification) => !notification.read_at).length ?? 0;

  return <main className="content-shell">
    <section className="card" aria-labelledby="host-home-heading">
      <p className="eyebrow">Resident home</p>
      <div className="mt-3 flex items-center gap-4">
        {logoUrl ? <Image unoptimized className="size-14 rounded-xl object-contain" src={logoUrl} alt={`${context.organization.name} logo`} width={56} height={56} /> : <span aria-hidden="true" className="flex size-14 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-xl font-black text-emerald-800">{context.organization.name.charAt(0)}</span>}
        <div><h1 id="host-home-heading" className="title mt-0">{context.organization.name}</h1><p className="text-sm text-slate-600">Signed in as {profile?.full_name ?? context.user.email ?? "Resident"}</p></div>
      </div>
      <p className="copy">Invite visitors with your own temporary link or code. Your account does not show visitor lists.</p>
      {profileError || !profile ? <p className="alert-error mt-5" role="alert">Your profile could not be loaded. Refresh this page or ask an administrator for help.</p> : null}
    </section>
    {profile?.full_name && profile.area_zone && profile.house_number && verification?.location_verified_at
      ? <ResidentPassPanel
        residentName={profile.full_name}
        residentAddress={[profile.house_number, profile.flat_unit, profile.area_zone].filter(Boolean).join(", ")}
        memberKind={profile.resident_status === "primary" ? "primary" : "member"}
      />
      : null}
    <section className="card mt-6" aria-labelledby="resident-notifications-heading">
      <div className="flex flex-wrap items-center justify-between gap-3"><div><p className="eyebrow">Gate updates</p><h2 id="resident-notifications-heading" className="section-heading mt-2">Visitor notifications {unreadNotifications ? <span className="status-badge status-expected align-middle">{unreadNotifications} new</span> : null}</h2></div>{unreadNotifications ? <form action={markAllNotificationsRead}><button className="button-ghost">Mark all read</button></form> : null}</div>
      {notifications?.length ? <ul className="mt-5 grid gap-3">{notifications.map((notification) => <li key={notification.id} className={`rounded-xl border p-4 ${notification.read_at ? "border-slate-200 bg-slate-50" : "border-emerald-200 bg-emerald-50"}`}><div className="flex items-start justify-between gap-3"><div><p className="font-semibold text-slate-900">{notification.message}</p><p className="mt-1 text-xs text-slate-500">{new Date(notification.created_at).toLocaleString("en-NG", { timeZone: context.organization.timezone })}</p></div>{!notification.read_at ? <form action={markNotificationRead}><input type="hidden" name="notificationId" value={notification.id} /><button className="link-button text-xs">Mark read</button></form> : null}</div></li>)}</ul> : <p className="copy">Gate updates will appear here when a visitor arrives.</p>}
    </section>
    {profile?.full_name && profile.verified_phone_e164 && profile.area_zone && profile.house_number && profile.property_status !== null && verification?.location_verified_at
      ? <CredentialPanel initialState={initialState} allowedPurposes={policy?.allowed_visitor_purposes ?? []} maxAllowedCompanions={policy?.max_visitor_companions ?? 9} />
      : <section className="card mt-6"><p className="eyebrow">Invitation access</p><h2 className="section-heading mt-2">Location verification required</h2><p className="copy">Complete your profile, then ask security to confirm your address in person. Invitations remain locked until verification.</p></section>}
    <section className="mt-6 grid gap-4 sm:grid-cols-2"><Link className="card transition hover:-translate-y-0.5 hover:border-emerald-300" href="/app/resident/profile"><p className="eyebrow">Personal details</p><h2 className="mt-2 text-xl font-bold">Name and contact</h2><p className="mt-2 text-sm leading-6 text-slate-600">Change your name, contact email, or verified phone without pausing access.</p></Link><Link className="card transition hover:-translate-y-0.5 hover:border-emerald-300" href="/app/resident/residence"><p className="eyebrow">Residence details</p><h2 className="mt-2 text-xl font-bold">Address and occupancy</h2><p className="mt-2 text-sm leading-6 text-slate-600">Review household location and resident status separately.</p></Link></section>
    <section className="card mt-6" aria-labelledby="host-help-heading">
      <p className="eyebrow">How visitor invitations work</p><h2 id="host-help-heading" className="section-heading mt-2">A simple visit from invite to exit</h2>
      <ol className="mt-5 list-decimal space-y-3 pl-5 text-sm leading-6 text-slate-700">
        <li>Share your temporary visitor invitation link or verification code.</li>
        <li>Choose the visit reason and the maximum number of companions before sharing the link.</li>
        <li>The visitor opens it and enters their name, phone number, and expected companion count.</li>
        <li>They receive a visit QR to show security at the gate.</li>
        <li>Security scans the QR, reviews the visit, then manually allows or denies entry.</li>
        <li>No smartphone? Ask the visitor to call you. Give them your current four-digit code for security to verify before recording the visit.</li>
      </ol>
      <p className="mt-5 text-sm font-medium text-amber-800">Your link and code expire after five minutes. The visitor&apos;s visit QR is a separate credential and remains usable only for that visit.</p>
    </section>
  </main>;
}

export default function LegacyHostPage() {
  redirect("/app/resident");
}
