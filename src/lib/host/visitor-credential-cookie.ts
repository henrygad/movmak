import { createCipheriv, createDecipheriv, createHmac, randomBytes } from "node:crypto";

export const hostCodeCookieName = "movmak-host-code";
export const visitorInvitationCookieName = "movmak-visitor-invitation";

export type StoredVisitorCredential = {
  userId: string;
  membershipId: string;
  organizationId: string;
  kind: "code" | "link";
  value: string;
  expiresAt: string;
  purpose: string;
  maxCompanionCount?: number;
};

export function visitorCredentialBelongsTo(value: StoredVisitorCredential, identity: {
  userId: string; membershipId: string; organizationId: string;
}) {
  return value.userId === identity.userId
    && value.membershipId === identity.membershipId
    && value.organizationId === identity.organizationId;
}

function cookieKey(serverSecret: string) {
  if (serverSecret.trim().length < 32) throw new Error("A strong server credential is required.");
  return createHmac("sha256", serverSecret).update("movmak:visitor-credential-cookie:v1").digest();
}

export function sealVisitorCredential(value: StoredVisitorCredential, serverSecret: string) {
  const nonce = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", cookieKey(serverSecret), nonce);
  const encrypted = Buffer.concat([cipher.update(JSON.stringify(value), "utf8"), cipher.final()]);
  return Buffer.concat([nonce, cipher.getAuthTag(), encrypted]).toString("base64url");
}

export function unsealVisitorCredential(raw: string, serverSecret: string, now = Date.now()): StoredVisitorCredential | null {
  try {
    const payload = Buffer.from(raw, "base64url");
    if (payload.length < 29) return null;
    const decipher = createDecipheriv("aes-256-gcm", cookieKey(serverSecret), payload.subarray(0, 12));
    decipher.setAuthTag(payload.subarray(12, 28));
    const value: unknown = JSON.parse(Buffer.concat([decipher.update(payload.subarray(28)), decipher.final()]).toString("utf8"));
    if (!value || typeof value !== "object") return null;
    const record = value as Record<string, unknown>;
    if (typeof record.userId !== "string" || typeof record.membershipId !== "string"
      || typeof record.organizationId !== "string" || (record.kind !== "code" && record.kind !== "link")
      || typeof record.value !== "string" || typeof record.expiresAt !== "string" || typeof record.purpose !== "string"
      || (record.maxCompanionCount !== undefined && typeof record.maxCompanionCount !== "number")) return null;
    const expiry = Date.parse(record.expiresAt);
    const validValue = record.kind === "code" ? /^\d{4}$/.test(record.value) : /^[A-Za-z0-9_-]{43}$/.test(record.value);
    if (!validValue || !Number.isFinite(expiry) || expiry <= now || expiry > now + 5 * 60_000 + 5_000) return null;
    return {
      userId: record.userId, membershipId: record.membershipId, organizationId: record.organizationId,
      kind: record.kind, value: record.value, expiresAt: record.expiresAt, purpose: record.purpose,
      ...(typeof record.maxCompanionCount === "number" ? { maxCompanionCount: record.maxCompanionCount } : {}),
    };
  } catch {
    return null;
  }
}
