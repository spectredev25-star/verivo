import { describe, expect, it } from "vitest";
import { validateVerificationFile } from "../libs/vendor-verification-validation";

describe("vendor verification file validation", () => {
  it("accepts supported document types within the size limit", () => {
    expect(
      validateVerificationFile({ size: 1024, type: "application/pdf" }),
    ).toEqual({ valid: true, extension: "pdf" });
    expect(
      validateVerificationFile({ size: 1024, type: "image/jpeg" }),
    ).toEqual({ valid: true, extension: "jpg" });
    expect(
      validateVerificationFile({ size: 1024, type: "image/png" }),
    ).toEqual({ valid: true, extension: "png" });
    expect(
      validateVerificationFile({ size: 1024, type: "image/webp" }),
    ).toEqual({ valid: true, extension: "webp" });
  });

  it("rejects missing, empty, unsupported, or oversized files", () => {
    expect(validateVerificationFile(null).valid).toBe(false);
    expect(
      validateVerificationFile({ size: 0, type: "application/pdf" }).valid,
    ).toBe(false);
    expect(
      validateVerificationFile({ size: 1, type: "text/plain" }).valid,
    ).toBe(false);
    expect(
      validateVerificationFile({
        size: 5 * 1024 * 1024 + 1,
        type: "application/pdf",
      }),
    ).toEqual({
      valid: false,
      error: "The file must be 5 MB or smaller.",
    });
  });
});
