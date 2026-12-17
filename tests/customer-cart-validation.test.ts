import { describe, expect, it } from "vitest";
import {
  getCartMutationStatus,
  isCartUuid,
  parseCartAddPayload,
  parseCartQuantityPayload,
} from "../libs/api/customer-cart-validation";

const productId = "50000000-0000-4000-8000-000000000001";

describe("customer cart request validation", () => {
  it("accepts a product UUID and defaults quantity to one", () => {
    expect(parseCartAddPayload({ productId })).toEqual({
      valid: true,
      value: { productId, quantity: 1 },
    });
  });

  it("accepts bounded whole-number quantities", () => {
    expect(parseCartAddPayload({ productId, quantity: 4 }).valid).toBe(true);
    expect(parseCartQuantityPayload({ quantity: 1000 })).toEqual({ valid: true, quantity: 1000 });
  });

  it("rejects malformed product identifiers and quantities", () => {
    expect(isCartUuid("not-a-uuid")).toBe(false);
    expect(parseCartAddPayload({ productId: "not-a-uuid" }).valid).toBe(false);
    for (const quantity of [0, -1, 1.5, "2", 1001, Number.NaN, Number.POSITIVE_INFINITY]) {
      expect(parseCartAddPayload({ productId, quantity }).valid).toBe(false);
      expect(parseCartQuantityPayload({ quantity }).valid).toBe(false);
    }
  });

  it("does not accept client-supplied price, stock or vendor values as mutation inputs", () => {
    const parsed = parseCartAddPayload({
      productId,
      quantity: 2,
      price: 0.01,
      stockQuantity: 999999,
      vendorId: "forged-vendor",
    });
    expect(parsed).toEqual({ valid: true, value: { productId, quantity: 2 } });
  });

  it("maps expected database rejections to safe HTTP statuses", () => {
    expect(getCartMutationStatus("Customer cart access required")).toBe(403);
    expect(getCartMutationStatus("Cart item not found")).toBe(404);
    expect(getCartMutationStatus("Product is unavailable")).toBe(409);
    expect(getCartMutationStatus("Requested quantity exceeds available stock")).toBe(409);
    expect(getCartMutationStatus("Invalid cart quantity")).toBe(400);
    expect(getCartMutationStatus("unexpected database error")).toBe(500);
  });
});
