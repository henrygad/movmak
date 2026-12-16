import Link from "next/link";
import { redirect } from "next/navigation";
import { getAccessContext } from "@/lib/auth/dal";
import { ArrowRight, Building2, Home, ShieldCheck } from "lucide-react";
import { MovmakLogo } from "@/components/movmak-logo";

const options = [
  { href: "/login/admin", label: "Administrator", copy: "Manage your organization, members and reports.", method: "Email, password or Google", icon: Building2 },
  { href: "/login/resident", label: "Resident", copy: "Create visitor passes and manage household access.", method: "Phone number and OTP", icon: Home },
  { href: "/login/security", label: "Security", copy: "Verify passes and record gate activity.", method: "Phone number and OTP", icon: ShieldCheck },
];

export default async function LoginPage() {
  const context = await getAccessContext();
  if (context.kind !== "unauthenticated") redirect("/app");
  return <main className="relative min-h-screen overflow-hidden bg-stone-100 px-4 py-8 sm:px-6 lg:grid lg:place-items-center lg:px-10"><div aria-hidden="true" className="absolute -left-24 -top-24 size-80 rounded-full bg-emerald-300/25 blur-3xl" /><div aria-hidden="true" className="absolute -bottom-32 -right-24 size-96 rounded-full bg-emerald-900/10 blur-3xl" /><section className="relative mx-auto w-full max-w-5xl"><div className="text-center"><Link className="inline-flex" href="/"><MovmakLogo size="large" /></Link><p className="eyebrow mt-9">Secure access</p><h1 className="mt-3 text-4xl font-black tracking-[-0.045em] text-slate-950 sm:text-5xl">Choose your account</h1><p className="mx-auto mt-4 max-w-xl text-base leading-7 text-slate-600">Select how you use Movmak. We will take you to the correct secure sign-in.</p></div><div className="mt-10 grid gap-4 md:grid-cols-3">{options.map((option) => { const Icon = option.icon; return <Link className="group relative overflow-hidden rounded-3xl border border-white/90 bg-white/70 p-6 shadow-[0_20px_60px_-38px_rgba(15,23,42,0.5)] backdrop-blur-xl transition duration-300 hover:-translate-y-1 hover:border-emerald-300 hover:bg-white" href={option.href} key={option.href}><span className="grid size-12 place-items-center rounded-2xl bg-emerald-100 text-emerald-800 transition group-hover:bg-emerald-700 group-hover:text-white"><Icon className="size-6" /></span><h2 className="mt-6 text-xl font-black text-slate-950">{option.label}</h2><p className="mt-2 min-h-12 text-sm leading-6 text-slate-600">{option.copy}</p><div className="mt-6 flex items-center justify-between border-t border-slate-200 pt-4"><span className="text-xs font-bold text-slate-500">{option.method}</span><ArrowRight className="size-5 text-emerald-700 transition group-hover:translate-x-1" /></div></Link>; })}</div><p className="mt-8 text-center text-sm text-slate-600">New organization? <Link className="link-button" href="/signup/admin">Create an administrator account</Link></p><p className="mt-5 text-center text-xs text-slate-400">Protected authentication · <Link className="hover:text-slate-700" href="/privacy">Privacy</Link> · <Link className="hover:text-slate-700" href="/terms">Terms</Link></p></section></main>;
}
