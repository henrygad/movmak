import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth/dal";
import { createClient } from "@/lib/supabase/server";
import { AppIcon } from "@/components/app-icon";
import { getMyJoinRequest } from "@/lib/auth/join-status";
import { accountTypeFromMetadata } from "@/lib/auth/signup-flow";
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
    const personalReady = Boolean(profile?.full_name?.trim());
    const residenceReady = Boolean(profile?.area_zone?.trim() && profile?.house_number?.trim() && profile?.property_status);
    return <main className="content-shell">
      <section className="workspace-page-label">
        <div className="flex flex-wrap items-start justify-between gap-3"><h1 className="section-heading">{personalReady && residenceReady && request?.request_status === "pending" ? "Your application is pending" : "Complete your profile"}</h1><span className={`status-badge ${request?.request_status === "rejected" ? "status-suspended" : "status-expected"}`}>{request?.request_status === "rejected" ? "Request not approved" : "Pending approval"}</span></div>
        {request?.organization_name ? <p className="text-sm text-slate-600">Applying to <strong className="text-slate-900">{request.organization_name}</strong></p> : null}
      </section>
      {profileError || !profile ? <p className="alert-error mt-6">Your profile could not be loaded.</p> : <><MemberProfileForm role="host" contactEmail={profile.contact_email} fullName={profile.full_name} phone={profile.phone} verifiedPhone={profile.verified_phone_e164} /><ResidenceDetailsForm residentStatus={profile.resident_status} occupancyType={profile.property_status ?? profile.occupancy_type} areaZone={profile.area_zone} houseNumber={profile.house_number} flatUnit={profile.flat_unit} legacyAddress={profile.address} /></>}
      <section className="mt-6 grid gap-4 sm:grid-cols-2">
        <article className="card"><div className="flex items-start gap-3"><span className="resident-feature-icon"><AppIcon name="pending" size={22} /></span><div><h2 className="section-heading">Approval progress</h2><p className="copy mt-1">Your account unlocks after verification and approval.</p></div></div><div className="mt-5 grid gap-3"><ResidentSetupCheck complete={personalReady} label="Personal details completed" /><ResidentSetupCheck complete={residenceReady} label="Residence details completed" /><ResidentSetupCheck complete={false} label="Security residence verification" /><ResidentSetupCheck complete={false} label="Administrator approval" /></div></article>
        <article className="card"><p className="eyebrow">Locked until approval</p><h2 className="section-heading mt-2">Resident services</h2><div className="mt-5 grid gap-3"><ResidentLockedFeature icon="resident-access" label="Personal gate-pass QR" /><ResidentLockedFeature icon="user-plus" label="Visitor invitations" /><ResidentLockedFeature icon="members" label="Family invitations" /></div></article>
      </section>
    </main>;
  }
  if (context.membership.role !== "host") redirect("/app");
  const profilePromise = supabase.from("user_profiles")
    .select("full_name, contact_email, phone, verified_phone_e164, address, occupancy_type, property_status, resident_status, area_zone, house_number, flat_unit").eq("user_id", context.user.id).maybeSingle();
  const verificationPromise = supabase.from("organization_memberships")
    .select("location_verified_at").eq("id", context.membership.id).maybeSingle();
  const notificationsPromise = supabase.from("resident_notifications")
    .select("id, event_type, message, read_at, created_at")
    .eq("resident_membership_id", context.membership.id).order("created_at", { ascending: false }).limit(10);
  const [{ data: profile, error: profileError }, { data: verification, error: verificationError }, { data: notifications, error: notificationsError }] = await Promise.all([
    profilePromise,
    verificationPromise,
    notificationsPromise,
  ]);
  const unreadNotifications = notifications?.filter((notification) => !notification.read_at).length ?? 0;

  return <main className="content-shell">
    <h1 className="sr-only">Resident home</h1>
    {profileError || !profile ? <p className="alert-error mb-3" role="alert">Your profile could not be loaded. Refresh this page or ask an administrator for help.</p> : null}
    {profile && !profileError ? (
      profile.full_name && profile.area_zone && profile.house_number && verification?.location_verified_at
      ? <ResidentPassPanel
        residentName={profile.full_name}
        residentAddress={[profile.house_number, profile.flat_unit, profile.area_zone].filter(Boolean).join(", ")}
        memberKind={profile.resident_status === "primary" ? "primary" : "member"}
      />
      : <section className="card" aria-labelledby="pass-unavailable-heading">
        <h2 id="pass-unavailable-heading" className="section-heading">Your pass is unavailable</h2>
        {verificationError ? <p className="copy">We couldn’t check your pass status. Refresh the page to try again.</p> : null}
        {!verificationError && !profile.full_name?.trim() ? <Link className="button-secondary mt-3" href="/app/resident/profile">Add your name</Link> : null}
        {!verificationError && profile.full_name?.trim() ? (
          <>
            <p className="copy">Security must confirm your household address before your pass is available.</p>
            <Link className="button-secondary mt-3" href="/app/resident/residence">View residence details</Link>
          </>
        ) : null}
      </section>
    ) : null}
    <section className="resident-quick-actions mt-6 grid gap-3 sm:grid-cols-3">
      <Link href="/app/resident/visitors"><AppIcon name="user-plus" size={24} /><span><strong>Invite a visitor</strong><small>Share a code, link or QR pass</small></span><AppIcon name="arrow-right" size={19} /></Link>
      <Link href="/app/resident/family"><AppIcon name="members" size={24} /><span><strong>Family</strong><small>Manage household access</small></span><AppIcon name="arrow-right" size={19} /></Link>
      <Link href="/app/resident/vehicles"><AppIcon name="vehicles" size={24} /><span><strong>Vehicles</strong><small>Register and review vehicles</small></span><AppIcon name="arrow-right" size={19} /></Link>
    </section>
    <section className="card mt-6" aria-labelledby="resident-notifications-heading">
      <div className="flex flex-wrap items-center justify-between gap-3"><div><p className="eyebrow">Gate updates</p><h2 id="resident-notifications-heading" className="section-heading mt-2">Visitor notifications {unreadNotifications ? <span className="status-badge status-expected align-middle">{unreadNotifications} new</span> : null}</h2></div><div className="flex items-center gap-2"><Link className="button-ghost" href="/app/resident/notifications">View all</Link>{unreadNotifications ? <form action={markAllNotificationsRead}><button className="button-ghost">Mark all read</button></form> : null}</div></div>
      {notificationsError ? <p className="copy" role="status">Gate updates could not be loaded. Try refreshing the page.</p> : notifications?.length ? <ul className="mt-5 grid gap-3">{notifications.map((notification) => <li key={notification.id} className={`rounded-xl border p-4 ${notification.read_at ? "border-slate-200 bg-slate-50" : "border-emerald-200 bg-emerald-50"}`}><div className="flex items-start justify-between gap-3"><div><p className="font-semibold text-slate-900">{notification.message}</p><p className="mt-1 text-xs text-slate-500">{new Date(notification.created_at).toLocaleString("en-NG", { timeZone: context.organization.timezone })}</p></div>{!notification.read_at ? <form action={markNotificationRead}><input type="hidden" name="notificationId" value={notification.id} /><button className="link-button text-xs">Mark read</button></form> : null}</div></li>)}</ul> : <p className="copy">You’ll be notified here when Security records your visitor entering or leaving the gate.</p>}
    </section>
    <section className="mt-6 grid gap-4 sm:grid-cols-2"><Link className="card transition hover:-translate-y-0.5 hover:border-emerald-300" href="/app/resident/profile"><p className="eyebrow">Personal details</p><h2 className="mt-2 text-xl font-bold">Name and contact</h2><p className="mt-2 text-sm leading-6 text-slate-600">Change your name, contact email, or verified phone without pausing access.</p></Link><Link className="card transition hover:-translate-y-0.5 hover:border-emerald-300" href="/app/resident/residence"><p className="eyebrow">Residence details</p><h2 className="mt-2 text-xl font-bold">Address and occupancy</h2><p className="mt-2 text-sm leading-6 text-slate-600">Review household location and resident status separately.</p></Link></section>
  </main>;
}

function ResidentSetupCheck({ complete, label }: { complete: boolean; label: string }) {
  return <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white/60 p-3"><span className={`flex size-7 items-center justify-center rounded-full text-sm font-black ${complete ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-900"}`}>{complete ? "✓" : "•"}</span><span className="font-semibold text-slate-800">{label}</span></div>;
}

function ResidentLockedFeature({ icon, label }: { icon: "resident-access" | "user-plus" | "members"; label: string }) {
  return <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white/60 p-3"><AppIcon className="text-slate-500" name={icon} size={20} /><span className="font-medium text-slate-700">{label}</span><span className="ml-auto text-xs font-bold uppercase tracking-wide text-amber-800">Locked</span></div>;
}

export default function LegacyHostPage() {
  redirect("/app/resident");
}
