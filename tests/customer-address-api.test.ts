import { afterEach, describe, expect, it, vi } from "vitest";
import type { NextRequest } from "next/server";
import { GET, POST } from "../app/api/addresses/route";
import { DELETE, PATCH } from "../app/api/addresses/[addressId]/route";
import { POST as SET_DEFAULT } from "../app/api/addresses/[addressId]/default/route";
import { getCustomerAddressContext } from "../libs/api/customer-addresses";

vi.mock("@/libs/api/customer-addresses", () => ({
  CUSTOMER_ADDRESS_SELECT: "id, user_id, label",
  getCustomerAddressContext: vi.fn(),
  isSameOriginAddressMutation: vi.fn(() => true),
}));

const customerId = "10000000-0000-4000-8000-000000000001";
const addressId = "60000000-0000-4000-8000-000000000001";
const savedAddress = {
  id: addressId,
  label: "Home",
  recipient_name: "Ada Lovelace",
  phone: "+234 801 234 5678",
  address_line: "12 Example Street",
  address_line2: null,
  city: "Lokoja",
  state: "Kogi",
  country: "Nigeria",
  is_default: false,
};

function request(url: string, method: string, body?: unknown): NextRequest {
  return new Request(url, {
    method,
    headers: { origin: "https://verivo.test", "content-type": "application/json" },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  }) as NextRequest;
}

function mockContext(supabase: Record<string, unknown>) {
  vi.mocked(getCustomerAddressContext).mockResolvedValue({
    ok: true,
    user: { id: customerId },
    supabase,
  } as never);
}

const payload = {
  label: "Home",
  recipientName: "Ada Lovelace",
  phone: "+234 801 234 5678",
  addressLine: "12 Example Street",
  addressLine2: "",
  city: "Lokoja",
  state: "Kogi",
  country: "Nigeria",
  isDefault: false,
};

afterEach(() => vi.clearAllMocks());

describe("customer addresses API", () => {
  it("lists only the authenticated customer's addresses", async () => {
    const query = {
      select: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      order: vi.fn().mockReturnThis(),
      then: (resolve: (value: unknown) => unknown) =>
        Promise.resolve({ data: [savedAddress], error: null }).then(resolve),
    };
    const from = vi.fn().mockReturnValue(query);
    mockContext({ from });

    const response = await GET();
    const result = await response.json();

    expect(response.status).toBe(200);
    expect(from).toHaveBeenCalledWith("addresses");
    expect(query.eq).toHaveBeenCalledWith("user_id", customerId);
    expect(result.data).toHaveLength(1);
  });

  it("rejects malformed input before accessing the database", async () => {
    const from = vi.fn();
    mockContext({ from });
    const response = await POST(request("https://verivo.test/api/addresses", "POST", { city: "Lokoja" }));
    expect(response.status).toBe(400);
    expect(from).not.toHaveBeenCalled();
  });

  it("rejects mutations without a trusted same-origin request", async () => {
    const { isSameOriginAddressMutation } = await import("../libs/api/customer-addresses");
    vi.mocked(isSameOriginAddressMutation).mockReturnValueOnce(false);
    const from = vi.fn();
    mockContext({ from });
    const response = await POST(request("https://verivo.test/api/addresses", "POST", payload));
    expect(response.status).toBe(403);
    expect(from).not.toHaveBeenCalled();
  });

  it("creates an address using the authenticated owner, not a client owner ID", async () => {
    const query = {
      insert: vi.fn().mockReturnThis(),
      select: vi.fn().mockReturnThis(),
      single: vi.fn().mockResolvedValueOnce({ data: savedAddress, error: null })
        .mockResolvedValueOnce({ data: savedAddress, error: null }),
      eq: vi.fn().mockReturnThis(),
    };
    const from = vi.fn().mockReturnValue(query);
    mockContext({ from });

    const response = await POST(request("https://verivo.test/api/addresses", "POST", {
      ...payload,
      user_id: "10000000-0000-4000-8000-000000000099",
    }));

    expect(response.status).toBe(201);
    expect(query.insert).toHaveBeenCalledWith(expect.objectContaining({
      user_id: customerId,
      recipient_name: "Ada Lovelace",
      address_line2: null,
      is_default: false,
    }));
    expect(query.insert.mock.calls[0][0]).not.toHaveProperty("user_id", "10000000-0000-4000-8000-000000000099");
  });

  it("updates only an address owned by the authenticated customer", async () => {
    const query = {
      update: vi.fn().mockReturnThis(),
      select: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      maybeSingle: vi.fn().mockResolvedValue({ data: savedAddress, error: null }),
      single: vi.fn().mockResolvedValue({ data: savedAddress, error: null }),
    };
    const from = vi.fn().mockReturnValue(query);
    mockContext({ from });

    const response = await PATCH(
      request(`https://verivo.test/api/addresses/${addressId}`, "PATCH", payload),
      { params: Promise.resolve({ addressId }) },
    );

    expect(response.status).toBe(200);
    expect(query.eq).toHaveBeenCalledWith("id", addressId);
    expect(query.eq).toHaveBeenCalledWith("user_id", customerId);
  });

  it("deletes only an address owned by the authenticated customer", async () => {
    const query = {
      delete: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      select: vi.fn().mockReturnThis(),
      maybeSingle: vi.fn().mockResolvedValue({ data: { id: addressId }, error: null }),
    };
    const from = vi.fn().mockReturnValue(query);
    mockContext({ from });

    const response = await DELETE(
      request(`https://verivo.test/api/addresses/${addressId}`, "DELETE"),
      { params: Promise.resolve({ addressId }) },
    );

    expect(response.status).toBe(200);
    expect(query.eq).toHaveBeenCalledWith("id", addressId);
    expect(query.eq).toHaveBeenCalledWith("user_id", customerId);
  });

  it("sets a default address through the owner-checked database function", async () => {
    const rpc = vi.fn().mockResolvedValue({ data: addressId, error: null });
    mockContext({ rpc });

    const response = await SET_DEFAULT(
      request(`https://verivo.test/api/addresses/${addressId}/default`, "POST"),
      { params: Promise.resolve({ addressId }) },
    );

    expect(response.status).toBe(200);
    expect(rpc).toHaveBeenCalledWith("set_customer_default_address", { p_address_id: addressId });
  });
});
