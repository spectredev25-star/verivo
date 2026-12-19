import { describe, expect, it } from "vitest";
import { isVendorNavigationActive } from "../components/vendor/vendor-navigation";

describe("vendor dashboard navigation active states", () => {
  it("activates overview only on the overview route", () => {
    expect(isVendorNavigationActive("/vendor/dashboard", "/vendor/dashboard")).toBe(true);
    expect(isVendorNavigationActive("/vendor/dashboard/products", "/vendor/dashboard")).toBe(false);
  });

  it("keeps Products active on product detail and edit routes", () => {
    expect(isVendorNavigationActive("/vendor/dashboard/products", "/vendor/dashboard/products")).toBe(true);
    expect(isVendorNavigationActive("/vendor/dashboard/products/123/edit", "/vendor/dashboard/products")).toBe(true);
  });

  it("activates Add product only on its exact route", () => {
    expect(isVendorNavigationActive("/vendor/dashboard/products/new", "/vendor/dashboard/products/new")).toBe(true);
    expect(isVendorNavigationActive("/vendor/dashboard/products/123/edit", "/vendor/dashboard/products/new")).toBe(false);
  });

  it("activates verification on its route and descendants", () => {
    expect(isVendorNavigationActive("/vendor/verification", "/vendor/verification")).toBe(true);
    expect(isVendorNavigationActive("/vendor/verification/history", "/vendor/verification")).toBe(true);
  });

  it("does not treat every route as the Shop route", () => {
    expect(isVendorNavigationActive("/", "/")).toBe(true);
    expect(isVendorNavigationActive("/products", "/")).toBe(false);
  });
});