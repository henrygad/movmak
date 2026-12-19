import { LogOut, ShieldCheck } from "lucide-react";
import { logout } from "@/app/login/actions";
import { Button } from "@/components/ui/button";
import { requireActiveMembership } from "@/lib/auth/dal";

export default async function AccountSettingsPage() {
  const context = await requireActiveMembership(["admin"]);
  return <main className="content-shell">
    <section className="workspace-page-label"><div><h1 className="section-heading">Account</h1><p className="copy">Review your sign-in account and manage your current session.</p></div></section>
    <section className="admin-glass-panel mt-6 max-w-3xl p-5 sm:p-7">
      <div className="flex items-start gap-4">
        <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-emerald-700/10 text-emerald-800"><ShieldCheck aria-hidden="true" /></span>
        <div className="min-w-0"><h2 className="text-lg font-bold text-slate-900">Signed-in administrator</h2><p className="mt-1 break-all text-sm text-slate-600">{context.user.email ?? "Google-authenticated administrator"}</p><p className="mt-3 text-sm leading-6 text-slate-600">Your sign-in email is managed by your authentication provider. Edit your public email or phone from Contact details.</p></div>
      </div>
      <form action={logout} className="mt-7 border-t border-stone-200 pt-5">
        <Button className="h-11 rounded-xl border border-red-200 bg-red-50 px-5 font-semibold text-red-800 hover:bg-red-100" type="submit"><LogOut aria-hidden="true" />Sign out</Button>
      </form>
    </section>
  </main>;
}
