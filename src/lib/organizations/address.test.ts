import { describe, expect, it } from "vitest";
import { formatNigerianOrganizationAddress } from "./address";

describe("formatNigerianOrganizationAddress", () => {
  it("formats a structured Nigerian address", () => {
    expect(formatNigerianOrganizationAddress({ country: "Nigeria", state: "Lagos", lga: "Eti-Osa", street: "12 Admiralty Way", additional: "Lekki Phase 1" }).value)
      .toBe("12 Admiralty Way, Lekki Phase 1, Eti-Osa LGA, Lagos, Nigeria");
  });

  it("rejects invalid state and postal values", () => {
    expect(formatNigerianOrganizationAddress({ country: "Nigeria", state: "Unknown", lga: "Central", street: "12 Main Road" }).error).toBeTruthy();
    expect(formatNigerianOrganizationAddress({ country: "Ghana", state: "Lagos", lga: "Eti-Osa", street: "12 Main Road" }).error).toBeTruthy();
  });
});
