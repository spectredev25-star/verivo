import { afterEach, describe, expect, it, vi } from "vitest";
import type { NextRequest } from "next/server";
import { POST } from "../app/api/cart/route";
import { DELETE, PATCH } from "../app/api/cart/items/[itemId]/route";
import { getCustomerCartContext } from "../libs/api/customer-cart";

vi.mock("@/libs/api/public-products", () => ({
  resolveProductImageUrl: vi.fn(),
}));

vi.mock("@/libs/api/customer-cart", () => ({
  getCustomerCartContext: vi.fn(),
  isSameOriginMutation: vi.fn(() => true),
}));

const productId = "50000000-0000-4000-8000-000000000001";
const itemId = "60000000-0000-4000-8000-000000000001";

function request(url: string, method: string, body?: unknown): NextRequest {
  return new Request(url, {
    method,
    headers: {
      origin: "https://verivo.test",
      "content-type": "application/json",
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  }) as NextRequest;
}

function mockCustomer(rpc: ReturnType<typeof vi.fn>) {
  vi.mocked(getCustomerCartContext).mockResolvedValue({
    ok: true,
    user: { id: "10000000-0000-4000-8000-000000000001" },
    supabase: { rpc } as never,
  } as never);
}

afterEach(() => vi.clearAllMocks());

describe("customer cart API", () => {
  it("rejects malformed add requests before database access", async () => {
    const response = await POST(request("https://verivo.test/api/cart", "POST", { productId: "bad" }),);
    expect(response.status).toBe(400);
    expect(getCustomerCartContext).not.toHaveBeenCalled();
  });

  it("rejects authenticated non-customers", async () => {
    vi.mocked(getCustomerCartContext).mockResolvedValue({
      ok: false,
      status: 403,
      supabase: {} as never,
    } as never);
    const response = await POST(request("https://verivo.test/api/cart", "POST", { productId }));
    expect(response.status).toBe(403);
  });

  it("adds using only product ID and quantity; database owns price and vendor identity", async () => {
    const rpc = vi.fn().mockResolvedValue({ data: itemId, error: null });
    mockCustomer(rpc);
    const response = await POST(request("https://verivo.test/api/cart", "POST", {
      productId,
      quantity: 2,
      price: 1,
      vendorId: "attacker-controlled",
      stockQuantity: 99999,
    }));
    expect(response.status).toBe(201);
    expect(rpc).toHaveBeenCalledWith("add_customer_cart_item", {
      p_product_id: productId,
      p_quantity: 2,
    });
  });

  it("returns a conflict when the database rejects an unavailable or over-stock product", async () => {
    const rpc = vi.fn().mockResolvedValue({
      data: null,
      error: { message: "Requested quantity exceeds available stock" },
    });
    mockCustomer(rpc);
    const response = await POST(request("https://verivo.test/api/cart", "POST", { productId, quantity: 6 }));
    expect(response.status).toBe(409);
  });

  it("updates quantity through the owner-checked database function", async () => {
    const rpc = vi.fn().mockResolvedValue({ data: itemId, error: null });
    mockCustomer(rpc);
    const response = await PATCH(
      request(`https://verivo.test/api/cart/items/${itemId}`, "PATCH", { quantity: 3 }),
      { params: Promise.resolve({ itemId }) },
    );
    expect(response.status).toBe(200);
    expect(rpc).toHaveBeenCalledWith("set_customer_cart_item_quantity", {
      p_cart_item_id: itemId,
      p_quantity: 3,
    });
  });

  it("returns not found when a remove target is not owned by the customer", async () => {
    const rpc = vi.fn().mockResolvedValue({ data: false, error: null });
    mockCustomer(rpc);
    const response = await DELETE(
      request(`https://verivo.test/api/cart/items/${itemId}`, "DELETE"),
      { params: Promise.resolve({ itemId }) },
    );
    expect(response.status).toBe(404);
    expect(rpc).toHaveBeenCalledWith("remove_customer_cart_item", {
      p_cart_item_id: itemId,
    });
  });
});
