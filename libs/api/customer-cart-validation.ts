export type CartPayloadResult =
  | { valid: true; value: { productId: string; quantity: number } }
  | { valid: false; error: string };

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function isCartUuid(value: unknown): value is string {
  return typeof value === "string" && UUID_PATTERN.test(value);
}

export function parseCartAddPayload(value: unknown): CartPayloadResult {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return { valid: false, error: "A valid cart item is required." };
  }

  const payload = value as Record<string, unknown>;
  if (!isCartUuid(payload.productId)) {
    return { valid: false, error: "A valid product is required." };
  }

  const quantity = payload.quantity === undefined ? 1 : payload.quantity;
  if (!Number.isSafeInteger(quantity) || (quantity as number) < 1 || (quantity as number) > 1000) {
    return { valid: false, error: "Quantity must be a whole number between 1 and 1000." };
  }

  return {
    valid: true,
    value: { productId: payload.productId, quantity: quantity as number },
  };
}

export function parseCartQuantityPayload(value: unknown):
  | { valid: true; quantity: number }
  | { valid: false; error: string } {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return { valid: false, error: "A valid quantity is required." };
  }

  const quantity = (value as Record<string, unknown>).quantity;
  if (!Number.isSafeInteger(quantity) || (quantity as number) < 1 || (quantity as number) > 1000) {
    return { valid: false, error: "Quantity must be a whole number between 1 and 1000." };
  }

  return { valid: true, quantity: quantity as number };
}

export function getCartMutationStatus(message: string): number {
  if (message.includes("Customer cart access required")) return 403;
  if (message.includes("Cart item not found")) return 404;
  if (message.includes("unavailable") || message.includes("exceeds available stock")) return 409;
  if (message.includes("Invalid cart quantity")) return 400;
  return 500;
}
