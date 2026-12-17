import { describe, expect, it } from "vitest";
import {
  detectProductImageType,
  MAX_PRODUCT_IMAGE_BYTES,
} from "../libs/api/product-image-validation";

describe("product image validation", () => {
  it("recognizes JPEG signatures", () => {
    expect(detectProductImageType(new Uint8Array([0xff, 0xd8, 0xff, 0x00])))
      .toEqual({ mime: "image/jpeg", extension: "jpg" });
  });

  it("recognizes PNG signatures", () => {
    expect(
      detectProductImageType(
        new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
      ),
    ).toEqual({ mime: "image/png", extension: "png" });
  });

  it("recognizes WebP signatures", () => {
    expect(
      detectProductImageType(
        new Uint8Array([
          0x52, 0x49, 0x46, 0x46, 0x00, 0x00, 0x00, 0x00,
          0x57, 0x45, 0x42, 0x50,
        ]),
      ),
    ).toEqual({ mime: "image/webp", extension: "webp" });
  });

  it("rejects SVG, renamed files, and unknown formats", () => {
    expect(detectProductImageType(new TextEncoder().encode("<svg></svg>"))).toBeNull();
    expect(detectProductImageType(new Uint8Array([0, 1, 2, 3]))).toBeNull();
  });

  it("sets a bounded upload size", () => {
    expect(MAX_PRODUCT_IMAGE_BYTES).toBe(4 * 1024 * 1024);
  });
});
