import { describe, expect, it } from "vitest";
import { detectOrganizationLogoExtension } from "./logo";

describe("detectOrganizationLogoExtension", () => {
  it("recognizes supported image signatures", () => {
    expect(detectOrganizationLogoExtension(new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))).toBe("png");
    expect(detectOrganizationLogoExtension(new Uint8Array([0xff, 0xd8, 0xff, 0xe0]))).toBe("jpg");
    expect(detectOrganizationLogoExtension(new Uint8Array([0x52, 0x49, 0x46, 0x46, 0, 0, 0, 0, 0x57, 0x45, 0x42, 0x50]))).toBe("webp");
  });

  it("rejects unsupported or disguised content", () => {
    expect(detectOrganizationLogoExtension(new TextEncoder().encode("<svg><script>bad()</script></svg>"))).toBeNull();
    expect(detectOrganizationLogoExtension(new Uint8Array())).toBeNull();
  });
});
