import { requireActiveMembership } from "@/lib/auth/dal";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import type { DatabaseWithPendingOnboarding } from "@/types/pending-database.types";
import { updateReportStatus } from "./actions";
import { LostPhoneRecoveryForm } from "./lost-phone-recovery-form";
export default async function AdminSecurityReportsPage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  await requireActiveMembership(["admin"]);
  const requested = (await searchParams).status;
  const status = requested && ["submitted", "under_review", "resolved"].includes(requested) ? requested : null;
  const supabase = await createClient<DatabaseWithPendingOnboarding>();
  const { data: reports, error } = await supabase.rpc("list_organization_security_reports", { p_status: status });
  if (error) throw new Error("Security reports could not be loaded.");
  const { data: verifications, error: verificationError } = await supabase.rpc("list_organization_lost_phone_verifications");
  if (verificationError) throw new Error("Lost-phone recovery verification details could not be loaded.");
  const verificationByReportId = new Map((verifications ?? []).map((verification) => [verification.report_id, verification]));

  return <main className="content-shell">
    <section className="workspace-page-label">
      <h1 className="section-heading">Resident security reports</h1>
      <p className="copy">Review reports from Residents. Security accounts cannot access this area.</p>
      <nav className="mt-5 flex flex-wrap gap-2">{[["All", ""], ["Submitted", "submitted"], ["Under review", "under_review"], ["Resolved", "resolved"]].map(([label, value]) => <a className="button-secondary" key={value} href={value ? `?status=${value}` : "/app/admin/security-reports"}>{label}</a>)}</nav>
    </section>
    <section className="mt-6 grid gap-4">
      {reports.map((report) => {
        const lostPhoneReport = report.category === "Lost or stolen phone or number";
        const verification = lostPhoneReport ? verificationByReportId.get(report.report_id) : undefined;

        return <article className="card" key={report.report_id}>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div><p className="eyebrow">{report.resident_name}</p><h2 className="section-heading mt-1">{report.category}</h2></div>
            <span className="status-badge status-expected capitalize">{report.status.replace("_", " ")}</span>
          </div>
          {lostPhoneReport ? <div className="mt-4 rounded-xl border border-red-200 bg-red-50 p-4 text-sm leading-6 text-red-950">
            {verification ? <>
              <p><strong>In-person identity check recorded.</strong> {verification.access_restored ? "Access was restored for this resident only." : "Access remains paused until the household address review is approved."}</p>
              <p className="mt-2">Verified by {verification.verified_by_name} on {new Date(verification.verified_at).toLocaleString("en-NG")}.</p>
            </> : <>
              <p><strong>This resident&apos;s account was suspended automatically.</strong> Meet the resident in person and verify their identity before restoring access.</p>
              <p className="mt-2">This process restores only this resident&apos;s membership. Family memberships are not changed.</p>
              <LostPhoneRecoveryForm reportId={report.report_id} />
            </>}
            <Link className="mt-3 inline-flex font-bold text-red-900 underline" href="/app/admin/members">Open member management</Link>
          </div> : null}
          <p className="mt-4 whitespace-pre-wrap text-sm leading-6 text-slate-700">{report.details}</p>
          <p className="mt-3 text-xs text-slate-500">Submitted {new Date(report.submitted_at).toLocaleString("en-NG")}</p>
          {!verification ? <form action={updateReportStatus} className="mt-5 flex flex-wrap items-end gap-3">
            <input type="hidden" name="reportId" value={report.report_id} />
            <label className="text-sm font-semibold">Status<select className="field min-w-44 font-normal" name="status" defaultValue={report.status}><option value="submitted">Submitted</option><option value="under_review">Under review</option>{!lostPhoneReport ? <option value="resolved">Resolved</option> : null}</select></label>
            <button className="button-primary">Update status</button>
          </form> : null}
        </article>;
      })}
      {!reports.length ? <section className="card"><p className="text-sm text-slate-600">No matching security reports.</p></section> : null}
    </section>
  </main>;
}
