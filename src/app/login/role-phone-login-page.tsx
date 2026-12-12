import Link from "next/link";
import { redirect } from "next/navigation";
import { getAccessContext } from "@/lib/auth/dal";
import { PhoneLoginForm } from "./phone-login-form";
import { BackLink } from "@/components/back-link";

export async function RolePhoneLoginPage({ role }: { role: "host" | "security" }) {
  const context = await getAccessContext();
  if (context.kind !== "unauthenticated") redirect("/app");
  const resident = role === "host";
  return <main className="page-shell"><section className="card w-full max-w-md"><div className="flex items-center justify-between"><BackLink href="/login" label="Choose another account" /><Link className="wordmark" href="/"><span className="wordmark-mark">M</span><span>Movmak</span></Link></div><p className="eyebrow mt-8">{resident ? "Resident" : "Security"} sign in</p><h1 className="title">Use your phone</h1><p className="copy">Enter your registered Nigerian phone number. We will send a six-digit OTP.</p><PhoneLoginForm nextPath={resident ? "/app/resident" : "/app/security"} expectedRole={role} /><p className="mt-6 text-center text-sm text-slate-600">New account? {resident ? "Use your estate's resident join link." : "Use the invitation sent by your administrator."}</p></section></main>;
}
