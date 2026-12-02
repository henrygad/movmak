import { createCipheriv, createDecipheriv, createHmac, randomBytes } from "node:crypto";

export const residentAccessCookieName = "movmak-resident-access";

export type StoredResidentAccessCredential = {
  userId: string;
  membershipId: string;
  organizationId: string;
  credentialId: string;
  token: string;
  code: string;
  expiresAt: string;
};

function cookieKey(serverSecret: string) {
  if (serverSecret.trim().length < 32) throw new Error("A strong server credential is required.");
  return createHmac("sha256", serverSecret).update("movmak:resident-access-cookie:v1").digest();
}

export function residentAccessCredentialBelongsTo(
  value: StoredResidentAccessCredential,
  identity: { userId: string; membershipId: string; organizationId: string },
) {
  return value.userId === identity.userId
    && value.membershipId === identity.membershipId
    && value.organizationId === identity.organizationId;
}

export function sealResidentAccessCredential(value: StoredResidentAccessCredential, serverSecret: string) {
  const nonce = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", cookieKey(serverSecret), nonce);
  const encrypted = Buffer.concat([cipher.update(JSON.stringify(value), "utf8"), cipher.final()]);
  return Buffer.concat([nonce, cipher.getAuthTag(), encrypted]).toString("base64url");
}

export function unsealResidentAccessCredential(raw: string, serverSecret: string, now = Date.now()) {
  try {
    const payload = Buffer.from(raw, "base64url");
    if (payload.toString("base64url") !== raw) return null;
    if (payload.length < 29) return null;
    const decipher = createDecipheriv("aes-256-gcm", cookieKey(serverSecret), payload.subarray(0, 12));
    decipher.setAuthTag(payload.subarray(12, 28));
    const value: unknown = JSON.parse(Buffer.concat([
      decipher.update(payload.subarray(28)), decipher.final(),
    ]).toString("utf8"));
    if (!value || typeof value !== "object") return null;
    const record = value as Record<string, unknown>;
    if (typeof record.userId !== "string" || typeof record.membershipId !== "string"
      || typeof record.organizationId !== "string" || typeof record.credentialId !== "string"
      || typeof record.token !== "string" || typeof record.code !== "string"
      || typeof record.expiresAt !== "string") return null;
    const expiry = Date.parse(record.expiresAt);
    if (!/^[0-9a-f-]{36}$/i.test(record.credentialId)
      || !/^[A-Za-z0-9_-]{43}$/.test(record.token) || !/^\d{4}$/.test(record.code)
      || !Number.isFinite(expiry) || expiry <= now || expiry > now + 5 * 60_000 + 5_000) return null;
    return {
      userId: record.userId,
      membershipId: record.membershipId,
      organizationId: record.organizationId,
      credentialId: record.credentialId,
      token: record.token,
      code: record.code,
      expiresAt: record.expiresAt,
    } satisfies StoredResidentAccessCredential;
  } catch {
    return null;
  }
}
