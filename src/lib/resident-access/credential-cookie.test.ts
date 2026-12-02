import { describe, expect, it } from "vitest";
import {
  residentAccessCredentialBelongsTo,
  sealResidentAccessCredential,
  unsealResidentAccessCredential,
  type StoredResidentAccessCredential,
} from "./credential-cookie";

const secret = "resident-cookie-test-secret-at-least-32-characters";
const now = Date.parse("2026-11-30T12:00:00.000Z");
const value: StoredResidentAccessCredential = {
  userId: "user-1",
  membershipId: "member-1",
  organizationId: "org-1",
  credentialId: "11111111-1111-4111-8111-111111111111",
  token: "A".repeat(43),
  code: "0427",
  expiresAt: new Date(now + 300_000).toISOString(),
};

describe("resident access credential cookie", () => {
  it("round-trips an encrypted credential", () => {
    const sealed = sealResidentAccessCredential(value, secret);
    expect(sealed).not.toContain(value.token);
    expect(unsealResidentAccessCredential(sealed, secret, now)).toEqual(value);
  });

  it("rejects expired and tampered values", () => {
    const sealed = sealResidentAccessCredential(value, secret);
    expect(unsealResidentAccessCredential(sealed, secret, now + 300_001)).toBeNull();
    expect(unsealResidentAccessCredential(`${sealed.slice(0, -1)}x`, secret, now)).toBeNull();
  });

  it("binds the pass to the signed-in identity", () => {
    expect(residentAccessCredentialBelongsTo(value, {
      userId: "user-1", membershipId: "member-1", organizationId: "org-1",
    })).toBe(true);
    expect(residentAccessCredentialBelongsTo(value, {
      userId: "user-2", membershipId: "member-1", organizationId: "org-1",
    })).toBe(false);
  });
});
