import Image from "next/image";
import { notFound } from "next/navigation";
import { BadgeCheck, Building2, CalendarDays, Mail, MapPin, Phone, ShieldCheck, UserRound } from "lucide-react";
import { AppIcon } from "@/components/app-icon";
import { BackLink } from "@/components/back-link";
import { MemberForm } from "@/app/app/admin/invitations/member-form";
import { requireActiveMembership } from "@/lib/auth/dal";
import { createClient } from "@/lib/supabase/server";
import type { DatabaseWithPendingOnboarding } from "@/types/pending-database.types";

export default async function MemberDetailsPage({ params, searchParams }: { params: Promise<{ membershipId: string }>; searchParams: Promise<{ tab?: string }> }) {
  const [{ membershipId }, query] = await Promise.all([params, searchParams]);
  const returnTab = query.tab === "security" || query.tab === "admin" ? query.tab : "host";
  const context = await requireActiveMembership(["admin"]);
  const supabase = await createClient<DatabaseWithPendingOnboarding>();
  const { data: membership, error: membershipError } = await supabase.from("organization_memberships")
    .select("id, user_id, role, status, created_at, updated_at, approved_at, approved_by_membership_id, location_verified_at, location_verified_by_membership_id, profile_reapproval_required_at")
    .eq("id", membershipId)
    .eq("organization_id", context.organization.id)
    .maybeSingle();
  if (membershipError) throw new Error("Unable to load member details.");
  if (!membership) notFound();

  const [{ data: profile, error: profileError }, { data: reviewers, error: reviewerError }] = await Promise.all([
    supabase.from("user_profiles")
      .select("full_name, contact_email, phone, verified_phone_e164, phone_verified_at, resident_status, property_status, occupancy_type, address, area_zone, house_number, flat_unit, profile_photo_path, updated_at")
      .eq("user_id", membership.user_id)
      .maybeSingle(),
    membership.approved_by_membership_id || membership.location_verified_by_membership_id
      ? supabase.from("organization_memberships").select("id, user_id")
        .eq("organization_id", context.organization.id)
        .in("id", [membership.approved_by_membership_id, membership.location_verified_by_membership_id].filter((id): id is string => Boolean(id)))
      : Promise.resolve({ data: [], error: null }),
  ]);
  if (profileError || reviewerError) throw new Error("Unable to load member profile details.");

  const reviewerIds = [...new Set((reviewers ?? []).map((reviewer) => reviewer.user_id))];
  const { data: reviewerProfiles, error: reviewerProfilesError } = reviewerIds.length
    ? await supabase.from("user_profiles").select("user_id, full_name").in("user_id", reviewerIds)
    : { data: [], error: null };
  if (reviewerProfilesError) throw new Error("Unable to load member verification details.");
  const namesByUser = new Map((reviewerProfiles ?? []).map((reviewer) => [reviewer.user_id, reviewer.full_name ?? "Organization member"]));
  const nameByMembership = new Map((reviewers ?? []).map((reviewer) => [reviewer.id, namesByUser.get(reviewer.user_id) ?? "Organization member"]));
  const photoUrl = profile?.profile_photo_path
    ? (await supabase.storage.from("member-profile-photos").createSignedUrl(profile.profile_photo_path, 900)).data?.signedUrl ?? null
    : null;
  const formatDate = (value: string | null) => value
    ? new Intl.DateTimeFormat("en-NG", { dateStyle: "medium", timeStyle: "short", timeZone: context.organization.timezone }).format(new Date(value))
    : "Not recorded";
  const memberName = profile?.full_name?.trim() || "Organization member";
  const isResident = membership.role === "host";
  const roleLabel = membership.role === "host" ? "Resident" : membership.role === "security" ? "Security" : "Administrator";
  const activationBlocked = Boolean(membership.profile_reapproval_required_at && !membership.location_verified_at);

  return <main className="content-shell">
    <BackLink className="mb-4" href={`/app/admin/members?tab=${returnTab}`} label="Back to members" />
    <section className="admin-glass-panel flex flex-col gap-5 p-5 sm:flex-row sm:items-center sm:p-7">
      <div className="grid size-20 shrink-0 place-items-center overflow-hidden rounded-2xl border border-emerald-900/10 bg-white text-emerald-800 shadow-sm">
        {photoUrl ? <Image unoptimized src={photoUrl} alt="Member profile" width={80} height={80} className="size-full object-cover" /> : <UserRound aria-hidden="true" className="size-9" />}
      </div>
      <div className="min-w-0 flex-1">
        <p className="eyebrow">Organization member · {context.organization.name}</p>
        <h1 className="section-heading mt-1 break-words">{memberName}</h1>
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <span className="status-badge">{roleLabel}</span>
          <span className={`status-badge status-${membership.status}`}>{membership.status}</span>
          {membership.profile_reapproval_required_at ? <span className="status-badge status-expected">Reapproval required</span> : null}
        </div>
      </div>
      <MemberForm id={membership.id} role={membership.role} status={membership.status} disabled={membership.user_id === context.user.id} activationBlocked={activationBlocked} />
    </section>

    <section aria-label="Member information" className="mt-5 grid gap-4 xl:grid-cols-2">
      <DetailSection icon="members" title="Personal details" description="Contact information saved to the member profile.">
        <Detail icon={<UserRound />} label="Full name" value={memberName} />
        <Detail icon={<Phone />} label="Phone number" value={profile?.phone || "Not provided"} />
        <Detail icon={<BadgeCheck />} label="Phone verification" value={profile?.verified_phone_e164 ? `Verified ${profile.phone_verified_at ? `on ${formatDate(profile.phone_verified_at)}` : ""}`.trim() : "Not verified"} />
        <Detail icon={<Mail />} label="Contact email" value={profile?.contact_email || "Not provided"} />
        <Detail icon={<CalendarDays />} label="Profile last updated" value={formatDate(profile?.updated_at ?? null)} />
      </DetailSection>

      <DetailSection icon="members" title="Organization membership" description="Role, access state, approval and verification records.">
        <Detail icon={<Building2 />} label="Role" value={roleLabel} />
        <Detail icon={<CalendarDays />} label="Member since" value={formatDate(membership.created_at)} />
        <Detail icon={<CalendarDays />} label="Last membership update" value={formatDate(membership.updated_at)} />
        <Detail icon={<ShieldCheck />} label="Approved" value={membership.approved_at ? `${formatDate(membership.approved_at)} · ${nameByMembership.get(membership.approved_by_membership_id ?? "") ?? "Administrator"}` : "Not recorded"} />
        {isResident ? <Detail icon={<MapPin />} label="Location verified" value={membership.location_verified_at ? `${formatDate(membership.location_verified_at)} · ${nameByMembership.get(membership.location_verified_by_membership_id ?? "") ?? "Security"}` : "Not verified"} /> : null}
      </DetailSection>

      {isResident ? <DetailSection icon="resident-access" title="Residence details" description="Household location and occupancy information on file.">
        <Detail icon={<UserRound />} label="Resident type" value={displayValue(profile?.resident_status)} />
        <Detail icon={<Building2 />} label="Occupancy status" value={displayValue(profile?.property_status ?? profile?.occupancy_type)} />
        <Detail icon={<MapPin />} label="Area or zone" value={displayValue(profile?.area_zone)} />
        <Detail icon={<MapPin />} label="House number or name" value={displayValue(profile?.house_number)} />
        <Detail icon={<MapPin />} label="Flat or unit" value={displayValue(profile?.flat_unit)} />
        <Detail icon={<MapPin />} label="Formatted address" value={displayValue(profile?.address)} />
      </DetailSection> : null}

      {membership.profile_reapproval_required_at ? <section className="admin-glass-panel p-5 sm:p-6" aria-labelledby="reauthorization-heading">
        <h2 className="section-heading" id="reauthorization-heading">Residence change awaiting approval</h2>
        <p className="mt-2 text-sm leading-6 text-slate-600">The primary resident changed protected residence details on {formatDate(membership.profile_reapproval_required_at)}. All active accounts linked to this household are paused until Security verifies the location and an administrator approves the change. Accounts paused for this review are then restored.</p>
      </section> : null}
    </section>
  </main>;
}

function DetailSection({ icon, title, description, children }: { icon: "members" | "resident-access"; title: string; description: string; children: React.ReactNode }) {
  return <section className="admin-glass-panel p-5 sm:p-6">
    <div className="mb-5 flex items-start gap-3">
      <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-emerald-700/10 text-emerald-800"><AppIcon name={icon} size={21} /></span>
      <div><h2 className="text-lg font-bold text-slate-900">{title}</h2><p className="mt-1 text-sm text-slate-600">{description}</p></div>
    </div>
    <dl className="grid gap-3 sm:grid-cols-2">{children}</dl>
  </section>;
}

function Detail({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return <div className="min-w-0 rounded-xl border border-stone-200/80 bg-white/55 p-3">
    <dt className="flex items-center gap-2 text-xs font-semibold text-stone-500">{icon}<span>{label}</span></dt>
    <dd className="mt-2 break-words text-sm font-medium leading-5 text-slate-900">{value}</dd>
  </div>;
}

function displayValue(value: string | null | undefined) {
  if (!value) return "Not provided";
  return value.replaceAll("_", " ").replace(/\b\w/g, (letter) => letter.toUpperCase());
}
