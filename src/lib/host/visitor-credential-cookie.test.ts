import { describe, expect, it } from "vitest";
import { sealVisitorCredential, unsealVisitorCredential, visitorCredentialBelongsTo, type StoredVisitorCredential } from "./visitor-credential-cookie";

const secret = "a-test-only-server-key-that-is-longer-than-32-characters";
const now = Date.parse("2026-12-14T22:00:00.000Z");
const identity = { userId: "user-one", membershipId: "member-one", organizationId: "org-one" };

describe("separate visitor credential cookies", () => {
  it.each([
    { kind: "code" as const, value: "1234" },
    { kind: "link" as const, value: "a".repeat(43), maxCompanionCount: 9 },
  ])("restores an encrypted $kind without exposing its raw value", (credential) => {
    const value: StoredVisitorCredential = { ...identity, ...credential, purpose: "Social visit", expiresAt: new Date(now + 300_000).toISOString() };
    const sealed = sealVisitorCredential(value, secret);
    expect(sealed).not.toContain(value.value);
    expect(unsealVisitorCredential(sealed, secret, now)).toEqual(value);
  });

  it("rejects an expired or identity-mismatched credential", () => {
    const value: StoredVisitorCredential = { ...identity, kind: "code", value: "1234", purpose: "Delivery", expiresAt: new Date(now + 300_000).toISOString() };
    expect(unsealVisitorCredential(sealVisitorCredential(value, secret), secret, now + 300_000)).toBeNull();
    expect(visitorCredentialBelongsTo(value, { ...identity, membershipId: "other" })).toBe(false);
  });
});
