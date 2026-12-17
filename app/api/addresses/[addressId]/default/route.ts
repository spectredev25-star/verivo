import { NextRequest, NextResponse } from "next/server";
import {
  getCustomerAddressContext,
  isSameOriginAddressMutation,
} from "@/libs/api/customer-addresses";
import { isAddressUuid } from "@/libs/api/customer-address-validation";

type RouteContext = { params: Promise<{ addressId: string }> };

export async function POST(request: NextRequest, { params }: RouteContext) {
  if (!isSameOriginAddressMutation(request)) {
    return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  }

  const { addressId } = await params;
  if (!isAddressUuid(addressId)) return NextResponse.json({ error: "Invalid address identifier." }, { status: 400 });

  const context = await getCustomerAddressContext();
  if (!context.ok) {
    return NextResponse.json({ error: "Sign in with a customer account to change your default address." }, { status: context.status });
  }

  const { data, error } = await context.supabase.rpc("set_customer_default_address", {
    p_address_id: addressId,
  });

  if (error) {
    console.error("Customer default address update failed:", error.message);
    const notFound = error.message.includes("Address not found");
    return NextResponse.json({ error: notFound ? "Address not found." : "Unable to change your default address." }, { status: notFound ? 404 : 409 });
  }

  return NextResponse.json({ data: { id: data, isDefault: true } });
}
