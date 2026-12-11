import { LogOut, ShieldCheck } from "lucide-react";
import { logout } from "@/app/login/actions";
import { Button } from "@/components/ui/button";
import { requireActiveMembership } from "@/lib/auth/dal";

export default async function AccountSettingsPage() {
  const context = await requireActiveMembership(["admin"]);
  return <main className="content-shell"><section className="admin-page-heading"><div><p className="eyebrow">Account and session</p><h1 className="title">Account</h1><p className="copy">Your authentication email remains separate from your contact details.</p></div></section><section className="admin-glass-panel mt-6 p-6"><div className="flex items-start gap-4"><span className="grid size-11 shrink-0 place-items-center rounded-xl bg-emerald-300/15 text-emerald-300"><ShieldCheck /></span><div><h2 className="text-lg font-bold text-white">Signed-in administrator</h2><p className="mt-1 text-sm text-emerald-50/65">{context.user.email ?? "Google-authenticated administrator"}</p></div></div><form action={logout} className="mt-8 border-t border-white/10 pt-6"><Button className="h-11 rounded-xl border border-red-300/25 bg-red-400/10 px-5 font-bold text-red-100 hover:bg-red-400/20" type="submit"><LogOut />Sign out</Button></form></section></main>;
}
