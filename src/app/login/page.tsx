import Link from "next/link";
import { redirect } from "next/navigation";
import { getAccessContext } from "@/lib/auth/dal";

const options = [
  { href: "/login/admin", label: "Administrator", copy: "Email, password, or Google", mark: "A" },
  { href: "/login/resident", label: "Resident", copy: "Phone number and OTP", mark: "R" },
  { href: "/login/security", label: "Security", copy: "Phone number and OTP", mark: "S" },
];

export default async function LoginPage() {
  const context = await getAccessContext();
  if (context.kind !== "unauthenticated") redirect("/app");
  return <main className="page-shell"><section className="w-full max-w-4xl"><div className="text-center"><Link className="wordmark" href="/"><span className="wordmark-mark">M</span><span>Movmak</span></Link><p className="eyebrow mt-8">Sign in</p><h1 className="title">Choose your account</h1><p className="copy mx-auto">Each account uses the simplest sign-in method for its role.</p></div><div className="mt-9 grid gap-4 md:grid-cols-3">{options.map((option) => <Link className="card group text-left transition hover:-translate-y-1 hover:border-emerald-300" href={option.href} key={option.href}><span className="flex size-12 items-center justify-center rounded-2xl bg-emerald-100 text-lg font-black text-emerald-800">{option.mark}</span><h2 className="mt-6 text-xl font-bold group-hover:text-emerald-800">{option.label}</h2><p className="mt-2 text-sm text-slate-500">{option.copy}</p><span className="mt-6 inline-block text-sm font-bold text-emerald-700">Continue →</span></Link>)}</div><p className="mt-8 text-center text-sm text-slate-600">New organization? <Link className="link-button" href="/signup/admin">Create an administrator account</Link></p></section></main>;
}
