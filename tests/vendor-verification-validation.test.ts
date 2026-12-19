import { describe, expect, it } from "vitest";
import {
  hasValidVerificationFileSignature,
  validateVerificationFile,
} from "../libs/vendor-verification-validation";

describe("vendor verification file validation", () => {
  it("accepts supported document types within the size limit", () => {
    for (const type of ["application/pdf", "image/jpeg", "image/png"]) {
      expect(validateVerificationFile({ size: 1024, type }).valid).toBe(true);
    }
    expect(validateVerificationFile({ size: 1024, type: "image/gif" }).valid).toBe(false);
  });

  it("rejects missing, empty, unsupported, or oversized files", () => {
    expect(validateVerificationFile(null).valid).toBe(false);
    expect(validateVerificationFile({ size: 0, type: "application/pdf" }).valid).toBe(false);
    expect(validateVerificationFile({ size: 1, type: "text/plain" }).valid).toBe(false);
    expect(validateVerificationFile({ size: 5 * 1024 * 1024 + 1, type: "application/pdf" }).valid).toBe(false);
  });

  it("validates file signatures instead of trusting MIME metadata", () => {
    expect(hasValidVerificationFileSignature(
      new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d]), "application/pdf"
    )).toBe(true);
    expect(hasValidVerificationFileSignature(
      new Uint8Array([0xff, 0xd8, 0xff]), "image/jpeg"
    )).toBe(true);
    expect(hasValidVerificationFileSignature(
      new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), "image/png"
    )).toBe(true);
    expect(hasValidVerificationFileSignature(
      new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d]), "image/png"
    )).toBe(false);
  });
});
