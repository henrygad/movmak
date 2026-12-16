import Link from "next/link";
import { redirect } from "next/navigation";
import { getAccessContext } from "@/lib/auth/dal";
import { safeNextPath } from "@/lib/auth/access";
import { LoginForm } from "../login-form";
import { GoogleAuthButton } from "../google-auth-button";
import { AuthShell } from "@/components/auth-shell";

export default async function AdminLoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const context = await getAccessContext();
  if (context.kind !== "unauthenticated") redirect("/app");
  const nextPath = safeNextPath((await searchParams).next ?? null);
  return <AuthShell eyebrow="Administrator sign in" title="Welcome back" description="Use your administrator email account to manage your organization." footer={<>Need an account? <Link className="link-button" href="/signup/admin">Create organization</Link></>}><GoogleAuthButton nextPath={nextPath} label="Continue with Google" /><div className="my-6 flex items-center gap-3 text-xs font-bold uppercase tracking-wider text-slate-400"><span className="h-px flex-1 bg-slate-200" />or use password<span className="h-px flex-1 bg-slate-200" /></div><LoginForm nextPath={nextPath} compact /></AuthShell>;
}
