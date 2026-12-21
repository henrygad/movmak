import { redirect } from "next/navigation";
import { getAccessContext } from "@/lib/auth/dal";
import { PhoneLoginForm } from "./phone-login-form";
import { AuthShell } from "@/components/auth-shell";
import { GoogleAuthButton } from "./google-auth-button";

export async function RolePhoneLoginPage({ role, error, recovery }: { role: "host" | "security"; error?: string; recovery?: string }) {
  const context = await getAccessContext();
  if (context.kind !== "unauthenticated") redirect("/app");
  const resident = role === "host";
  return <AuthShell title={resident ? "Resident sign in" : "Security sign in"} footer={<>New account? {resident ? "Use your estate's resident join link." : "Use the invitation sent by your administrator."}</>}>
    {error === "invitation_required" ? <p className="alert-error mt-4" role="alert">Use the invitation link from your estate to create a Resident or Security account.</p> : null}
    {resident && recovery === "reported" ? <p className="alert-success mt-4" role="status">Your account is suspended and your report was sent to the organization administrator. Contact them to verify your identity before access is restored.</p> : null}
    {resident ? <p className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm leading-6 text-amber-950"><strong>Lost your phone or number?</strong> Try Google sign-in if it is linked to your account. If you cannot sign in, contact your organization administrator in person and ask them to suspend only your membership.</p> : null}
    <GoogleAuthButton nextPath={resident ? "/app/resident" : "/app/security"} accountType={role} mode="login" label="Sign in with Google" />
    <div className="mt-4 flex items-center gap-3 text-sm font-medium text-slate-600">
      <span aria-hidden="true" className="h-px flex-1 bg-slate-200" />
      or
      <span aria-hidden="true" className="h-px flex-1 bg-slate-200" />
    </div>
    <PhoneLoginForm nextPath={resident ? "/app/resident" : "/app/security"} expectedRole={role} />
  </AuthShell>;
}
