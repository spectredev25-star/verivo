import { describe, expect, it } from "vitest";
import { validateVerificationFile } from "../libs/vendor-verification-validation";

describe("vendor verification file validation", () => {
  it("accepts supported document types within the Storage limit", () => {
    expect(
      validateVerificationFile({ size: 1024, type: "application/pdf" }),
    ).toEqual({ valid: true, extension: "pdf" });
    expect(
      validateVerificationFile({ size: 1024, type: "image/jpeg" }),
    ).toEqual({ valid: true, extension: "jpg" });
    expect(
      validateVerificationFile({ size: 1024, type: "image/png" }),
    ).toEqual({ valid: true, extension: "png" });
  });

  it("rejects missing, empty, unsupported, or oversized files", () => {
    expect(validateVerificationFile(null).valid).toBe(false);
    expect(
      validateVerificationFile({ size: 0, type: "application/pdf" }).valid,
    ).toBe(false);
    expect(
      validateVerificationFile({ size: 1, type: "image/webp" }).valid,
    ).toBe(false);
    expect(
      validateVerificationFile({ size: 1, type: "text/plain" }).valid,
    ).toBe(false);
    expect(
      validateVerificationFile({
        size: 10 * 1024 * 1024 + 1,
        type: "application/pdf",
      }),
    ).toEqual({
      valid: false,
      error: "The file must be 10 MB or smaller.",
    });
  });
});
