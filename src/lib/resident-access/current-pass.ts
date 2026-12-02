import "server-only";

import { cookies } from "next/headers";
import { createClient } from "@/lib/supabase/server";
import type { DatabaseWithPendingOnboarding } from "@/types/pending-database.types";
import {
  residentAccessCookieName,
  residentAccessCredentialBelongsTo,
  unsealResidentAccessCredential,
} from "./credential-cookie";
import { formatResidentAccessQr, hashResidentAccessCode, hashResidentAccessToken } from "./credentials";
import type { ResidentPassState } from "./pass-state";

export async function readCurrentResidentPass(
  identity: { userId: string; membershipId: string; organizationId: string },
  serverSecret: string,
): Promise<ResidentPassState | null> {
  const raw = (await cookies()).get(residentAccessCookieName)?.value;
  if (!raw) return null;
  const stored = unsealResidentAccessCredential(raw, serverSecret);
  if (!stored || !residentAccessCredentialBelongsTo(stored, identity)) return null;
  const supabase = await createClient<DatabaseWithPendingOnboarding>();
  const { data, error } = await supabase.rpc("check_my_resident_access_credential", {
    p_token_hash: hashResidentAccessToken(stored.token),
    p_code_hash: hashResidentAccessCode(stored.code, serverSecret),
  });
  const current = data?.[0];
  if (error || !current || current.credential_id !== stored.credentialId
    || current.expires_at !== stored.expiresAt) return null;
  return {
    error: null,
    credentialId: stored.credentialId,
    qrPayload: formatResidentAccessQr(stored.token),
    code: stored.code,
    expiresAt: stored.expiresAt,
  };
}
