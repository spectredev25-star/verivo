import { describe, expect, it } from "vitest";
import { isStorefrontRouteActive } from "../components/storefront/storefront-header";

describe("storefront navigation active states", () => {
  it("activates Home only on the homepage", () => {
    expect(isStorefrontRouteActive("/", "/")).toBe(true);
    expect(isStorefrontRouteActive("/products", "/")).toBe(false);
  });

  it("keeps Shop active on product catalogue routes", () => {
    expect(isStorefrontRouteActive("/products", "/products")).toBe(true);
    expect(isStorefrontRouteActive("/products/item-slug", "/products")).toBe(true);
    expect(isStorefrontRouteActive("/login", "/products")).toBe(false);
  });

  it("activates account and vendor links only on their route trees", () => {
    expect(isStorefrontRouteActive("/register", "/register")).toBe(true);
    expect(isStorefrontRouteActive("/vendor/onboarding", "/vendor/onboarding")).toBe(true);
    expect(isStorefrontRouteActive("/vendor/onboarding/documents", "/vendor/onboarding")).toBe(true);
  });
});
