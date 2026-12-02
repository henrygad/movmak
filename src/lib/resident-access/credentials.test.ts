import { describe, expect, it } from "vitest";
import {
  createResidentAccessCredential,
  formatResidentAccessQr,
  hashResidentAccessCode,
  hashResidentAccessToken,
  parseResidentAccessQr,
} from "./credentials";

const secret = "resident-access-test-secret-at-least-32-characters";

describe("resident access credentials", () => {
  it("creates an opaque QR and four-digit code", () => {
    const credential = createResidentAccessCredential(secret);
    expect(credential.token).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(credential.code).toMatch(/^\d{4}$/);
    expect(parseResidentAccessQr(credential.qrPayload)).toBe(credential.token);
    expect(credential.qrPayload).not.toContain(credential.code);
  });

  it("rejects unrelated or malformed QR values", () => {
    expect(parseResidentAccessQr("movmak:visit:v1:value")).toBeNull();
    expect(parseResidentAccessQr("movmak:resident-pass:v1:short")).toBeNull();
  });

  it("uses deterministic, domain-separated hashes", () => {
    const token = "A".repeat(43);
    expect(hashResidentAccessToken(token)).toBe(hashResidentAccessToken(token));
    expect(hashResidentAccessCode("1234", secret)).toBe(hashResidentAccessCode("1234", secret));
    expect(hashResidentAccessCode("1234", secret)).not.toBe(hashResidentAccessToken(token));
    expect(formatResidentAccessQr(token)).toBe(`movmak:resident-pass:v1:${token}`);
  });

  it("requires a strong server secret", () => {
    expect(() => createResidentAccessCredential("short")).toThrow();
    expect(() => hashResidentAccessCode("1234", "short")).toThrow();
  });
});
