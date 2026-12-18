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
  return <AuthShell title="Administrator sign in" footer={<>Need an account? <Link className="link-button" href="/signup/admin">Create an administrator account</Link></>}>
    <GoogleAuthButton nextPath={nextPath} accountType="admin" label="Sign in with Google" />
    <div className="my-4 flex items-center gap-3 text-sm font-medium text-slate-600">
      <span aria-hidden="true" className="h-px flex-1 bg-slate-200" />
      or
      <span aria-hidden="true" className="h-px flex-1 bg-slate-200" />
    </div>
    <LoginForm nextPath={nextPath} compact />
  </AuthShell>;
}
