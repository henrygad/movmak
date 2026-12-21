import { requireActiveMembership } from "@/lib/auth/dal";
import { createClient } from "@/lib/supabase/server";
import type { DatabaseWithPendingOnboarding } from "@/types/pending-database.types";
import { BackLink } from "@/components/back-link";
import { MemberDirectory } from "../invitations/member-directory";

export default async function MembersPage({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const requestedTab = (await searchParams).tab;
  const initialTab = requestedTab === "security" || requestedTab === "admin" ? requestedTab : "host";
  const context = await requireActiveMembership(["admin"]);
  const supabase = await createClient<DatabaseWithPendingOnboarding>();
  const { data: memberships, error: memberError } = await supabase
    .from("organization_memberships")
    .select("id, user_id, role, status, created_at, location_verified_at, location_verified_by_membership_id, approved_at, approved_by_membership_id, profile_reapproval_required_at")
    .eq("organization_id", context.organization.id)
    .order("created_at");
  if (memberError) throw new Error("Unable to load organization members.");

  const userIds = memberships.map((member) => member.user_id);
  const { data: profiles, error: profileError } = userIds.length
    ? await supabase.from("user_profiles").select("user_id, full_name, phone, contact_email").in("user_id", userIds)
    : { data: [], error: null };
  if (profileError) throw new Error("Unable to load organization member profiles.");

  const names = new Map(profiles.map((profile) => [profile.user_id, profile.full_name]));
  const memberNames = new Map(memberships.map((member) => [member.id, names.get(member.user_id) ?? "Organization user"]));
  const profilesByUser = new Map(profiles.map((profile) => [profile.user_id, profile]));
  const memberDirectory = memberships.map((member) => ({
    ...member,
    name: names.get(member.user_id) ?? "Organization user",
    phone: profilesByUser.get(member.user_id)?.phone ?? null,
    contact_email: profilesByUser.get(member.user_id)?.contact_email ?? null,
    location_verifier_name: memberNames.get(member.location_verified_by_membership_id ?? "") ?? null,
    approver_name: memberNames.get(member.approved_by_membership_id ?? "") ?? null,
  }));

  return (
    <main className="content-shell">
      <BackLink className="mb-4" href="/app/admin" label="Go back" />
      <section className="workspace-page-label">
        <h1 className="section-heading">Members</h1>
        <p className="copy">Browse organization members by account type or search by name, phone, email, or status.</p>
      </section>
      <div className="mt-5">
        <MemberDirectory members={memberDirectory} currentUserId={context.user.id} initialTab={initialTab} />
      </div>
    </main>
  );
}
