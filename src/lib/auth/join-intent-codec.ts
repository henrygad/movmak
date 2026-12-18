import { createCipheriv, createDecipheriv, createHmac, randomBytes } from "node:crypto";
import { isPlausibleInvitationToken } from "@/lib/auth/invitations";
import { joinPath } from "@/lib/auth/signup-flow";

export const joinIntentMetadataKey = "movmak_join_intent";

function encryptionKey(secret: string) {
  if (secret.trim().length < 32) throw new Error("A strong server credential is required.");
  return createHmac("sha256", secret).update("movmak:member-join:v1").digest();
}

function invitationFromPath(path: string) {
  try {
    const url = new URL(path, "http://movmak.local");
    if (url.origin !== "http://movmak.local" || !["/join", "/family/accept"].includes(url.pathname)) return null;
    const token = url.searchParams.get("token");
    if (!token || !isPlausibleInvitationToken(token)) return null;
    return url.pathname === "/family/accept" ? `family:${token}` : token;
  } catch {
    return null;
  }
}

export function sealJoinIntentPath(path: string, secret: string) {
  const token = invitationFromPath(path);
  if (!token) return null;
  const nonce = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", encryptionKey(secret), nonce);
  const encrypted = Buffer.concat([cipher.update(token, "utf8"), cipher.final()]);
  return Buffer.concat([nonce, cipher.getAuthTag(), encrypted]).toString("base64url");
}

export function openJoinIntentPath(value: string, secret: string) {
  try {
    const payload = Buffer.from(value, "base64url");
    if (payload.length < 29) return null;
    const decipher = createDecipheriv("aes-256-gcm", encryptionKey(secret), payload.subarray(0, 12));
    decipher.setAuthTag(payload.subarray(12, 28));
    const token = Buffer.concat([decipher.update(payload.subarray(28)), decipher.final()]).toString("utf8");
    if (token.startsWith("family:") && isPlausibleInvitationToken(token.slice(7))) {
      return `/family/accept?token=${encodeURIComponent(token.slice(7))}`;
    }
    return isPlausibleInvitationToken(token) ? joinPath(token) : null;
  } catch {
    return null;
  }
}

export function readSealedJoinIntent(metadata: unknown) {
  if (!metadata || typeof metadata !== "object") return null;
  const value = Reflect.get(metadata, joinIntentMetadataKey);
  return typeof value === "string" && value ? value : null;
}

export function shouldRecoverJoinIntent(fallbackPath: string) {
  return fallbackPath === "/app" || fallbackPath.startsWith("/app/");
}
