import Link from "next/link";
import { redirect } from "next/navigation";
import { getAccessContext } from "@/lib/auth/dal";
import { safeNextPath } from "@/lib/auth/access";
import { LoginForm } from "../login-form";
import { GoogleAuthButton } from "../google-auth-button";
import { BackLink } from "@/components/back-link";

export default async function AdminLoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const context = await getAccessContext();
  if (context.kind !== "unauthenticated") redirect("/app");
  const nextPath = safeNextPath((await searchParams).next ?? null);
  return <main className="page-shell"><section className="card w-full max-w-md"><div className="flex items-center justify-between"><BackLink href="/login" label="Choose another account" /><Link className="wordmark" href="/"><span className="wordmark-mark">M</span><span>Movmak</span></Link></div><p className="eyebrow mt-8">Administrator sign in</p><h1 className="title">Welcome back</h1><p className="copy">Use your administrator email account.</p><GoogleAuthButton nextPath={nextPath} label="Continue with Google" /><div className="my-6 flex items-center gap-3 text-xs font-bold uppercase tracking-wider text-slate-400"><span className="h-px flex-1 bg-slate-200" />or use password<span className="h-px flex-1 bg-slate-200" /></div><LoginForm nextPath={nextPath} compact /><p className="mt-6 text-center text-sm text-slate-600">Need an account? <Link className="link-button" href="/signup/admin">Create organization</Link></p></section></main>;
}
