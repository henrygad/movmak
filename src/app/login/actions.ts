"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { safeNextPath, validateLoginCredentials } from "@/lib/auth/access";
import { hostCredentialCookieName } from "@/lib/host/credential-cookie";
import { hostCodeCookieName, visitorInvitationCookieName } from "@/lib/host/visitor-credential-cookie";
import { cookies } from "next/headers";
import { resolvePostAuthPath } from "@/lib/auth/join-intent";

export type LoginState = { error: string | null };

export async function login(
  _previousState: LoginState,
  formData: FormData,
): Promise<LoginState> {
  const email = formData.get("email");
  const password = formData.get("password");
  const next = safeNextPath(formData.get("next")?.toString() ?? null);

  const validationError = validateLoginCredentials(email, password);
  if (validationError) return { error: validationError };

  if (typeof email !== "string" || typeof password !== "string") {
    return { error: "Enter your sign-in details." };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) {
    console.error("Supabase login failed", {
      name: error.name,
      message: error.message,
      code: error.code,
      status: error.status,
    });
    return { error: "The email or password is incorrect." };
  }

  const { data: memberships, error: membershipError } = await supabase
    .from("organization_memberships").select("role");
  const accountType = data.user?.user_metadata.account_type;
  const isAdministrator = memberships?.some((membership) => membership.role === "admin")
    || (!memberships?.length && (accountType === "admin" || accountType === undefined));
  if (membershipError || !isAdministrator) {
    await supabase.auth.signOut();
    return { error: "This sign-in page is only for organization administrators." };
  }

  redirect(await resolvePostAuthPath(next, data.user?.user_metadata));
}

export async function logout() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  const cookieStore = await cookies();
  cookieStore.set(hostCredentialCookieName, "", { path: "/app", maxAge: 0 });
  cookieStore.set(hostCodeCookieName, "", { path: "/app", maxAge: 0 });
  cookieStore.set(visitorInvitationCookieName, "", { path: "/app", maxAge: 0 });
  redirect("/login");
}
