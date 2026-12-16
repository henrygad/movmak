"use client";

import { useActionState } from "react";
import { signup, type SignupState } from "./actions";
import { PasswordField } from "@/components/password-field";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { LoaderCircle, Mail, UserPlus } from "lucide-react";

const initialState: SignupState = { error: null, submitted: false };

export function SignupForm({ nextPath, accountLabel, accountType }: { nextPath: string; accountLabel: string; accountType: "admin" | "host" | "security" }) {
  const [state, action, pending] = useActionState(signup, initialState);
  if (state.submitted) return <Alert className="mt-7 border-emerald-200 bg-emerald-50 text-emerald-900"><AlertTitle>Check your email</AlertTitle><AlertDescription>Open the confirmation email, including your spam folder if needed. {accountLabel === "Organization owner" ? "Organization setup comes next." : "An administrator must approve access."}</AlertDescription></Alert>;
  return <form action={action} className="mt-8 space-y-5">
    <input type="hidden" name="next" value={nextPath} />
    <input type="hidden" name="accountType" value={accountType} />
    <div><label className="text-sm font-bold text-slate-800" htmlFor="email"><Mail className="mr-2 inline size-4 text-emerald-700" />Email address</label><Input className="mt-2 h-12 rounded-xl border-slate-300 bg-white text-base" id="email" name="email" type="email" autoComplete="email" placeholder="you@example.com" required /></div>
    <div><label className="text-sm font-bold text-slate-800" htmlFor="password">Password</label><PasswordField autoComplete="new-password" minLength={12} /><p className="mt-2 text-xs text-slate-500">Use at least 12 characters.</p></div>
    {state.error ? <Alert className="border-red-200 bg-red-50 text-red-900" variant="destructive"><AlertTitle>Account not created</AlertTitle><AlertDescription className="text-red-800">{state.error}</AlertDescription></Alert> : null}
    <Button className="h-12 w-full rounded-xl bg-emerald-700 font-black text-white hover:bg-emerald-800" disabled={pending} type="submit">{pending ? <><LoaderCircle className="animate-spin" />Creating account…</> : <><UserPlus />Create account</>}</Button>
  </form>;
}
