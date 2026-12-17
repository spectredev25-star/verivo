import { describe, expect, it } from "vitest";
import { isPubliclyEligibleListing, isPubliclyEligibleStore } from "../libs/api/storefront-eligibility";

describe("public storefront eligibility", () => {
  it("allows public storefronts only for active stores", () => {
    expect(isPubliclyEligibleStore("active")).toBe(true);
    expect(isPubliclyEligibleStore("pending")).toBe(false);
    expect(isPubliclyEligibleStore("suspended")).toBe(false);
    expect(isPubliclyEligibleStore(null)).toBe(false);
  });

  it("allows only active listings with positive integer stock from active stores", () => {
    expect(isPubliclyEligibleListing("active", "active", 1)).toBe(true);
    expect(isPubliclyEligibleListing("pending", "active", 1)).toBe(false);
    expect(isPubliclyEligibleListing("suspended", "active", 1)).toBe(false);
    expect(isPubliclyEligibleListing("active", "draft", 1)).toBe(false);
    expect(isPubliclyEligibleListing("active", "archived", 1)).toBe(false);
    expect(isPubliclyEligibleListing("active", "active", 0)).toBe(false);
    expect(isPubliclyEligibleListing("active", "active", -1)).toBe(false);
    expect(isPubliclyEligibleListing("active", "active", 1.5)).toBe(false);
    expect(isPubliclyEligibleListing("active", "active", "2")).toBe(false);
  });
});
