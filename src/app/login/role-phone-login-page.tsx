import { redirect } from "next/navigation";
import { getAccessContext } from "@/lib/auth/dal";
import { PhoneLoginForm } from "./phone-login-form";
import { AuthShell } from "@/components/auth-shell";
import { GoogleAuthButton } from "./google-auth-button";

export async function RolePhoneLoginPage({ role }: { role: "host" | "security" }) {
  const context = await getAccessContext();
  if (context.kind !== "unauthenticated") redirect("/app");
  const resident = role === "host";
  return <AuthShell title={resident ? "Resident sign in" : "Security sign in"} footer={<>New account? {resident ? "Use your estate's resident join link." : "Use the invitation sent by your administrator."}</>}>
    <GoogleAuthButton nextPath={resident ? "/app/resident" : "/app/security"} accountType={role} label="Sign in with Google" />
    <div className="mt-4 flex items-center gap-3 text-sm font-medium text-slate-600">
      <span aria-hidden="true" className="h-px flex-1 bg-slate-200" />
      or
      <span aria-hidden="true" className="h-px flex-1 bg-slate-200" />
    </div>
    <PhoneLoginForm nextPath={resident ? "/app/resident" : "/app/security"} expectedRole={role} />
  </AuthShell>;
}
