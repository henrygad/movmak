"use client";

import { useActionState } from "react";
import { login, type LoginState } from "./actions";
import { PasswordField } from "@/components/password-field";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { LoaderCircle, LogIn, Mail } from "lucide-react";

const initialState: LoginState = { error: null };

export function LoginForm({ nextPath, compact = false }: { nextPath: string; compact?: boolean }) {
  const [state, action, pending] = useActionState(login, initialState);

  return (
    <form action={action} className={compact ? "space-y-5" : "mt-8 space-y-5"}>
      <input type="hidden" name="next" value={nextPath} />
      <div>
        <label className="text-sm font-bold text-slate-800" htmlFor="email">
          <Mail className="mr-2 inline size-4 text-emerald-700" />Email address
        </label>
        <Input className="mt-2 h-12 rounded-xl border-slate-300 bg-white text-base" id="email" name="email" type="email" autoComplete="email" placeholder="you@example.com" required />
      </div>
      <div>
        <label className="text-sm font-bold text-slate-800" htmlFor="password">
          Password
        </label>
        <PasswordField autoComplete="current-password" minLength={8} />
      </div>
      {state.error ? <Alert className="border-red-200 bg-red-50 text-red-900" variant="destructive"><AlertTitle>Sign-in failed</AlertTitle><AlertDescription className="text-red-800">{state.error}</AlertDescription></Alert> : null}
      <Button className="h-12 w-full rounded-xl bg-emerald-700 font-black text-white hover:bg-emerald-800" disabled={pending} type="submit">{pending ? <><LoaderCircle className="animate-spin" />Signing in…</> : <><LogIn />Sign in</>}</Button>
    </form>
  );
}
