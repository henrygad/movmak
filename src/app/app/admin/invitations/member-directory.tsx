"use client";

import Link from "next/link";
import { Search } from "lucide-react";
import { useMemo, useState } from "react";
import { AppIcon } from "@/components/app-icon";
import { Input } from "@/components/ui/input";
import { HistoryTabs } from "@/components/history-tabs";
import { TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { MembershipStatus, OrganizationRole } from "@/lib/auth/access";
import { MemberForm } from "./member-form";

type DirectoryMember = {
  id: string;
  user_id: string;
  role: OrganizationRole;
  status: MembershipStatus;
  name: string;
  phone: string | null;
  contact_email: string | null;
  location_verified_at: string | null;
  location_verifier_name: string | null;
  approved_at: string | null;
  approver_name: string | null;
  profile_reapproval_required_at: string | null;
};

const roles: { value: OrganizationRole; label: string; icon: "members" | "security" | "building" }[] = [
  { value: "host", label: "Residents", icon: "members" },
  { value: "security", label: "Security", icon: "security" },
  { value: "admin", label: "Administrators", icon: "building" },
];

export function MemberDirectory({ members, currentUserId, initialTab }: { members: DirectoryMember[]; currentUserId: string; initialTab: OrganizationRole }) {
  const [query, setQuery] = useState("");
  const normalizedQuery = query.trim().toLocaleLowerCase("en-NG");
  const byRole = useMemo(() => new Map(roles.map(({ value }) => [value, members.filter((member) => member.role === value)])), [members]);

  function matches(member: DirectoryMember) {
    if (!normalizedQuery) return true;
    return [member.name, member.phone ?? "", member.contact_email ?? "", member.status]
      .some((value) => value.toLocaleLowerCase("en-NG").includes(normalizedQuery));
  }

  return <section className="grid gap-4">
    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
      <label className="text-sm font-semibold text-slate-900" htmlFor="member-directory-search">Search members</label>
      <p className="mt-1 text-sm text-slate-600">Find someone by name, phone number, email, or account status.</p>
      <div className="relative mt-3 max-w-2xl">
        <Search aria-hidden="true" className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-slate-500" />
        <Input id="member-directory-search" aria-label="Search members by name, phone, email, or status" className="h-12 border-slate-300 bg-white pl-10 text-slate-900 shadow-sm placeholder:text-slate-500 focus-visible:border-emerald-700 focus-visible:ring-emerald-600/20" onChange={(event) => setQuery(event.target.value)} placeholder="Search members" type="search" value={query} />
      </div>
    </div>
    <HistoryTabs initialValue={initialTab} queryKey="tab">
      <TabsList aria-label="Filter organization members by account type" className="w-full justify-start overflow-x-auto">
        {roles.map(({ value, label, icon }) => <TabsTrigger className="gap-2" key={value} value={value}><AppIcon name={icon} size={17} />{label}<span className="admin-tab-count">{byRole.get(value)?.length ?? 0}</span></TabsTrigger>)}
      </TabsList>
      {roles.map(({ value, label }) => {
        const filtered = (byRole.get(value) ?? []).filter(matches);
        return <TabsContent className="mt-4" key={value} value={value}>
          <div className="grid gap-4">
            {filtered.map((member) => <article className="card" key={member.id}>
              <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <Link className="break-words text-lg font-bold text-emerald-800 hover:underline" href={`/app/admin/members/${member.id}?tab=${value}`}>{member.name}</Link>
                  <p className="mt-1 text-sm text-slate-600">{memberRoleLabel(member.role)} · {member.status}</p>
                  <p className="mt-2 break-all text-sm text-slate-600">{member.phone || "Phone not provided"}{member.contact_email ? ` · ${member.contact_email}` : ""}</p>
                </div>
                {member.profile_reapproval_required_at ? <span className="status-badge status-expected">Reapproval required</span> : null}
              </div>
              {member.role === "host" && member.location_verified_at ? <p className="mb-2 text-xs text-slate-600">Location verified by {member.location_verifier_name ?? "Security"}.</p> : null}
              {member.approved_at ? <p className="mb-3 text-xs text-slate-600">Approved by {member.approver_name ?? "an administrator"}.</p> : null}
              <MemberForm id={member.id} role={member.role} status={member.status} disabled={member.user_id === currentUserId} activationBlocked={Boolean(member.profile_reapproval_required_at && !member.location_verified_at)} />
              <Link className="mt-4 inline-flex text-sm font-semibold text-emerald-800 hover:underline" href={`/app/admin/members/${member.id}?tab=${value}`}>View full details <span aria-hidden="true" className="ml-1">→</span></Link>
            </article>)}
            {!filtered.length ? <div className="card py-8 text-center"><p className="font-semibold text-slate-800">{normalizedQuery ? "No matching members" : `No ${label.toLowerCase()} yet`}</p><p className="mt-1 text-sm text-slate-600">{normalizedQuery ? "Try a different name, phone number, email, or status." : "Approved members will appear here."}</p></div> : null}
          </div>
        </TabsContent>;
      })}
    </HistoryTabs>
  </section>;
}

function memberRoleLabel(role: OrganizationRole) {
  return role === "host" ? "Resident" : role === "security" ? "Security" : "Administrator";
}
