import { describe, expect, it } from "vitest";
import { formatNigerianOrganizationAddress } from "./address";

describe("formatNigerianOrganizationAddress", () => {
  it("formats a structured Nigerian address", () => {
    expect(formatNigerianOrganizationAddress({ street: "12 Admiralty Way", landmark: "Near the roundabout", area: "Lekki Phase 1", city: "Lagos", state: "Lagos", postalCode: "106104" }).value)
      .toBe("12 Admiralty Way, Near the roundabout, Lekki Phase 1, Lagos, Lagos 106104, Nigeria");
  });

  it("rejects invalid state and postal values", () => {
    expect(formatNigerianOrganizationAddress({ street: "12 Main Road", area: "Central", city: "Lagos", state: "Unknown" }).error).toBeTruthy();
    expect(formatNigerianOrganizationAddress({ street: "12 Main Road", area: "Central", city: "Lagos", state: "Lagos", postalCode: "123" }).error).toBeTruthy();
  });
});
