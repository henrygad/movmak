import { createHash, randomBytes } from "node:crypto";

const qrPrefix = "movmak:resident-pass:v1:";
const tokenPattern = /^[A-Za-z0-9_-]{43}$/;

export function createResidentAccessCredential() {
  const token = randomBytes(32).toString("base64url");
  return {
    token,
    tokenHash: hashResidentAccessToken(token),
    qrPayload: formatResidentAccessQr(token),
  };
}

export function formatResidentAccessQr(token: string) {
  if (!tokenPattern.test(token)) throw new Error("Resident access token is invalid.");
  return `${qrPrefix}${token}`;
}

export function parseResidentAccessQr(payload: string) {
  const trimmed = payload.trim();
  if (!trimmed.startsWith(qrPrefix)) return null;
  const token = trimmed.slice(qrPrefix.length);
  return tokenPattern.test(token) ? token : null;
}

export function hashResidentAccessToken(token: string) {
  if (!tokenPattern.test(token)) throw new Error("Resident access token is invalid.");
  return toPostgresBytea(createHash("sha256").update(token, "utf8").digest("hex"));
}

function toPostgresBytea(hex: string) {
  return `\\x${hex}`;
}
