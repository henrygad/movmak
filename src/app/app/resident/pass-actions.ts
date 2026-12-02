"use server";

import { cookies } from "next/headers";
import { requireActiveMembership } from "@/lib/auth/dal";
import { createClient } from "@/lib/supabase/server";
import type { DatabaseWithPendingOnboarding } from "@/types/pending-database.types";
import { createResidentAccessCredential } from "@/lib/resident-access/credentials";
import {
  residentAccessCookieName,
  sealResidentAccessCredential,
} from "@/lib/resident-access/credential-cookie";
import {
  readCurrentResidentPass,
} from "@/lib/resident-access/current-pass";
import { emptyResidentPassState, type ResidentPassState } from "@/lib/resident-access/pass-state";

export async function getResidentPass(refresh = false): Promise<ResidentPassState> {
  const context = await requireActiveMembership(["host"]);
  const serverSecret = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!serverSecret) return { ...emptyResidentPassState, error: "Resident passes are not configured." };
  const identity = {
    userId: context.user.id,
    membershipId: context.membership.id,
    organizationId: context.organization.id,
  };
  try {
    const current = await readCurrentResidentPass(identity, serverSecret);
    if (current && !refresh) return current;
    const supabase = await createClient<DatabaseWithPendingOnboarding>();
    for (let attempt = 0; attempt < 5; attempt += 1) {
      const credential = createResidentAccessCredential(serverSecret);
      const { data, error } = await supabase.rpc("issue_resident_access_credential", {
        p_token_hash: credential.tokenHash,
        p_code_hash: credential.codeHash,
      });
      const issued = data?.[0];
      if (error?.code === "23505" && attempt < 4) continue;
      if (error || !issued) {
        return {
          ...(current ?? emptyResidentPassState),
          error: error?.code === "42501"
            ? "Your resident access is not active. Ask Security or an administrator for help."
            : "A resident pass could not be prepared. Try again.",
        };
      }
      const stored = {
        ...identity,
        credentialId: issued.credential_id,
        token: credential.token,
        code: credential.code,
        expiresAt: issued.expires_at,
      };
      (await cookies()).set(
        residentAccessCookieName,
        sealResidentAccessCredential(stored, serverSecret),
        {
          httpOnly: true,
          secure: process.env.NODE_ENV === "production",
          sameSite: "lax",
          path: "/app",
          maxAge: Math.max(1, Math.min(300, Math.floor((Date.parse(issued.expires_at) - Date.now()) / 1000))),
        },
      );
      return {
        error: null,
        credentialId: issued.credential_id,
        qrPayload: credential.qrPayload,
        code: credential.code,
        expiresAt: issued.expires_at,
      };
    }
    return { ...emptyResidentPassState, error: "A unique resident code could not be prepared. Try again." };
  } catch {
    return { ...emptyResidentPassState, error: "Resident passes are temporarily unavailable." };
  }
}
