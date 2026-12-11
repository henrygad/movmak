import { describe, expect, it } from "vitest";
import {
  createResidentAccessCredential,
  formatResidentAccessQr,
  hashResidentAccessToken,
  parseResidentAccessQr,
} from "./credentials";

describe("resident access credentials", () => {
  it("creates an opaque resident QR", () => {
    const credential = createResidentAccessCredential();
    expect(credential.token).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(parseResidentAccessQr(credential.qrPayload)).toBe(credential.token);
  });

  it("rejects unrelated or malformed QR values", () => {
    expect(parseResidentAccessQr("movmak:visit:v1:value")).toBeNull();
    expect(parseResidentAccessQr("movmak:resident-pass:v1:short")).toBeNull();
  });

  it("uses deterministic token hashes", () => {
    const token = "A".repeat(43);
    expect(hashResidentAccessToken(token)).toBe(hashResidentAccessToken(token));
    expect(formatResidentAccessQr(token)).toBe(`movmak:resident-pass:v1:${token}`);
  });
});
