import Link from "next/link";
import { redirect } from "next/navigation";
import { getAccessContext } from "@/lib/auth/dal";
import { ArrowRight, Building2, Home, ShieldCheck } from "lucide-react";
import { MovmakLogo } from "@/components/movmak-logo";

const options = [
  { href: "/login/admin", label: "Administrator", copy: "Manage your organization, members and reports.", method: "Email and password or Google", icon: Building2 },
  { href: "/login/resident", label: "Resident", copy: "Create visitor passes and manage household access.", method: "Google or phone OTP", icon: Home },
  { href: "/login/security", label: "Security", copy: "Verify passes and record gate activity.", method: "Google or phone OTP", icon: ShieldCheck },
];

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const context = await getAccessContext();
  if (context.kind !== "unauthenticated") redirect("/app");
  const error = (await searchParams).error;
  const message = error === "callback"
    ? "Google sign-in didn’t finish. Choose your account type and try again."
    : error === "confirmation"
      ? "The email confirmation link could not be used. If you’ve already confirmed your email, choose Administrator to sign in."
      : null;

  return (
    <main className="grid min-h-dvh place-items-center bg-stone-100 px-4 py-6 sm:px-6">
      <section className="w-full min-w-0 max-w-4xl">
        <header className="text-center">
          <Link className="inline-flex" href="/"><MovmakLogo size="large" /></Link>
          <h1 className="mt-4 text-2xl font-bold tracking-tight text-slate-950 sm:text-4xl">Choose your account</h1>
        </header>
        {message ? <p role="alert" className="alert-error mx-auto mt-4 max-w-lg">{message}</p> : null}
        <div className="mt-5 grid gap-3 sm:grid-cols-3">
          {options.map(({ href, icon: Icon, label, copy, method }) => (
            <Link className="group flex min-w-0 items-center gap-3 rounded-2xl border border-stone-200 bg-white/80 p-3 shadow-sm transition hover:border-emerald-300 hover:bg-white sm:flex-col sm:items-start sm:p-5" key={href} href={href}>
              <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-emerald-100 text-emerald-800"><Icon className="size-5" aria-hidden="true" /></span>
              <div className="min-w-0 flex-1">
                <h2 className="text-base font-bold text-slate-950">{label}</h2>
                <p className="mt-1 text-sm text-slate-700">{method}</p>
                <p className="mt-2 hidden text-sm leading-5 text-slate-600 sm:block">{copy}</p>
              </div>
              <ArrowRight className="ml-auto size-4 shrink-0 text-emerald-800 motion-safe:transition-transform motion-safe:group-hover:translate-x-0.5" aria-hidden="true" />
            </Link>
          ))}
        </div>
        <p className="mt-5 text-center text-sm text-slate-700">New organization? <Link className="link-button" href="/signup/admin">Create an administrator account</Link></p>
        <p className="mt-3 text-center text-xs text-slate-600"><Link className="hover:underline" href="/privacy">Privacy</Link> · <Link className="hover:underline" href="/terms">Terms</Link></p>
      </section>
    </main>
  );
}
