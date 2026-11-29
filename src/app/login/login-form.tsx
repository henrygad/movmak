"use client";

import { useActionState } from "react";
import { login, type LoginState } from "./actions";
import { PasswordField } from "@/components/password-field";

const initialState: LoginState = { error: null };

export function LoginForm({ nextPath, compact = false }: { nextPath: string; compact?: boolean }) {
  const [state, action, pending] = useActionState(login, initialState);

  return (
    <form action={action} className={compact ? "space-y-5" : "mt-8 space-y-5"}>
      <input type="hidden" name="next" value={nextPath} />
      <div>
        <label className="text-sm font-medium text-slate-800" htmlFor="email">
          Email address
        </label>
        <input className="field" id="email" name="email" type="email" autoComplete="email" required />
      </div>
      <div>
        <label className="text-sm font-medium text-slate-800" htmlFor="password">
          Password
        </label>
        <PasswordField autoComplete="current-password" minLength={8} />
      </div>
      {state.error ? <p className="alert-error" role="alert">{state.error}</p> : null}
      <button className="button-primary w-full" disabled={pending} type="submit">
        {pending ? "Signing in…" : "Sign in"}
      </button>
    </form>
  );
}
