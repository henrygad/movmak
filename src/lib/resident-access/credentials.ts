import { createHash, createHmac, randomBytes, randomInt } from "node:crypto";

const qrPrefix = "movmak:resident-pass:v1:";
const tokenPattern = /^[A-Za-z0-9_-]{43}$/;

export function createResidentAccessCredential(serverSecret: string) {
  if (serverSecret.trim().length < 32) throw new Error("A strong server credential is required.");
  const token = randomBytes(32).toString("base64url");
  const code = randomInt(0, 10_000).toString().padStart(4, "0");
  return {
    token,
    code,
    tokenHash: hashResidentAccessToken(token),
    codeHash: hashResidentAccessCode(code, serverSecret),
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

export function hashResidentAccessCode(code: string, serverSecret: string) {
  if (!/^\d{4}$/.test(code)) throw new Error("Resident access code is invalid.");
  if (serverSecret.trim().length < 32) throw new Error("A strong server credential is required.");
  return toPostgresBytea(
    createHmac("sha256", serverSecret)
      .update(`movmak:resident-access-code:v1:${code}`, "utf8")
      .digest("hex"),
  );
}

function toPostgresBytea(hex: string) {
  return `\\x${hex}`;
}
