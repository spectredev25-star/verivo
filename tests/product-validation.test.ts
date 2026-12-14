import { describe, expect, it } from "vitest";
import {
  isProductStatus,
  parseCategoryId,
  parsePositivePrice,
  parseStock,
} from "../libs/api/products";

describe("product API input validation", () => {
  it("accepts positive finite prices and rejects invalid prices", () => {
    expect(parsePositivePrice(12.5)).toBe(12.5);
    expect(parsePositivePrice(" 12.5 ")).toBe(12.5);
    expect(parsePositivePrice(0)).toBeNull();
    expect(parsePositivePrice(-1)).toBeNull();
    expect(parsePositivePrice("")).toBeNull();
    expect(parsePositivePrice(Infinity)).toBeNull();
  });

  it("accepts non-negative integer stock quantities only", () => {
    expect(parseStock(0)).toBe(0);
    expect(parseStock("4")).toBe(4);
    expect(parseStock(-1)).toBeNull();
    expect(parseStock(1.5)).toBeNull();
    expect(parseStock("")).toBeNull();
  });

  it("accepts only the product statuses currently supported by the API", () => {
    expect(isProductStatus("draft")).toBe(true);
    expect(isProductStatus("active")).toBe(true);
    expect(isProductStatus("archived")).toBe(true);
    expect(isProductStatus("pending")).toBe(false);
    expect(isProductStatus(null)).toBe(false);
  });

  it("accepts category IDs or explicit empty values, but rejects other input types", () => {
    expect(parseCategoryId("category-id")).toEqual({
      valid: true,
      categoryId: "category-id",
    });
    expect(parseCategoryId(null)).toEqual({
      valid: true,
      categoryId: null,
    });
    expect(parseCategoryId("")).toEqual({
      valid: true,
      categoryId: null,
    });
    expect(parseCategoryId(12)).toEqual({ valid: false });
    expect(parseCategoryId(undefined)).toEqual({ valid: false });
  });
});
