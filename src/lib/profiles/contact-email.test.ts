import { describe, expect, it } from "vitest";
import { normalizeContactEmail } from "./contact-email";

describe("normalizeContactEmail", () => {
  it("normalizes an optional contact email", () => {
    expect(normalizeContactEmail(" Resident@Example.COM ")).toBe("resident@example.com");
  });

  it("allows the contact email to be omitted", () => {
    expect(normalizeContactEmail("   ")).toBeNull();
  });

  it.each(["resident", "resident@example", "resident @example.com", "a@@example.com"])(
    "rejects %s",
    (value) => expect(normalizeContactEmail(value)).toBeUndefined(),
  );
});
