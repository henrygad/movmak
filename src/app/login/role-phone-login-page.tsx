import { redirect } from "next/navigation";
import { getAccessContext } from "@/lib/auth/dal";
import { PhoneLoginForm } from "./phone-login-form";
import { AuthShell } from "@/components/auth-shell";

export async function RolePhoneLoginPage({ role }: { role: "host" | "security" }) {
  const context = await getAccessContext();
  if (context.kind !== "unauthenticated") redirect("/app");
  const resident = role === "host";
  return <AuthShell eyebrow={`${resident ? "Resident" : "Security"} sign in`} title="Use your phone" description="Enter your registered phone number. We will send a secure six-digit code." footer={<>New account? {resident ? "Use your estate's resident join link." : "Use the invitation sent by your administrator."}</>}><PhoneLoginForm nextPath={resident ? "/app/resident" : "/app/security"} expectedRole={role} /></AuthShell>;
}
