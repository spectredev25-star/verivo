import { describe, expect, it } from "vitest";
import { parseProductDiscoveryParams } from "../libs/api/product-discovery";

describe("product discovery query validation", () => {
  it("uses bounded defaults and accepts supported filters", () => {
    expect(parseProductDiscoveryParams(new URLSearchParams())).toEqual({
      valid: true,
      value: { page: 1, limit: 12, sort: "newest", query: undefined, category: undefined },
    });
    expect(parseProductDiscoveryParams(new URLSearchParams(
      "page=3&limit=24&q=rice&category=home-living&sort=price_asc",
    ))).toEqual({
      valid: true,
      value: { page: 3, limit: 24, query: "rice", category: "home-living", sort: "price_asc" },
    });
  });

  it("rejects malformed, zero, negative, and excessive page values", () => {
    for (const page of ["0", "-1", "1.5", "1e4", "1001", "999999999999999999999"]) {
      expect(parseProductDiscoveryParams(new URLSearchParams({ page })).valid).toBe(false);
    }
  });

  it("rejects excessive page sizes", () => {
    for (const limit of ["0", "-2", "25", "50", "abc"]) {
      expect(parseProductDiscoveryParams(new URLSearchParams({ limit })).valid).toBe(false);
    }
  });

  it("bounds search text and rejects control characters", () => {
    expect(parseProductDiscoveryParams(new URLSearchParams({ q: "x".repeat(101) })).valid).toBe(false);
    expect(parseProductDiscoveryParams(new URLSearchParams({ q: "rice\\nwatch" })).valid).toBe(false);
    expect(parseProductDiscoveryParams(new URLSearchParams({ q: "rice watch" })).valid).toBe(true);
  });

  it("accepts only slug-shaped categories and supported sort keys", () => {
    expect(parseProductDiscoveryParams(new URLSearchParams({ category: "home-living" })).valid).toBe(true);
    expect(parseProductDiscoveryParams(new URLSearchParams({ category: "home living" })).valid).toBe(false);
    expect(parseProductDiscoveryParams(new URLSearchParams({ category: "fashion,or(status.eq.active)" })).valid).toBe(false);
    expect(parseProductDiscoveryParams(new URLSearchParams({ sort: "created_at.desc" })).valid).toBe(false);
    expect(parseProductDiscoveryParams(new URLSearchParams({ sort: "price_desc" })).valid).toBe(true);
  });
});
