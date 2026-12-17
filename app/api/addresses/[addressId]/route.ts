import { NextRequest, NextResponse } from "next/server";
import {
  CUSTOMER_ADDRESS_SELECT,
  getCustomerAddressContext,
  isSameOriginAddressMutation,
} from "@/libs/api/customer-addresses";
import {
  getAddressMutationStatus,
  isAddressUuid,
  parseCustomerAddressPayload,
} from "@/libs/api/customer-address-validation";

type RouteContext = { params: Promise<{ addressId: string }> };

export async function PATCH(request: NextRequest, { params }: RouteContext) {
  if (!isSameOriginAddressMutation(request)) {
    return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  }

  const { addressId } = await params;
  if (!isAddressUuid(addressId)) return NextResponse.json({ error: "Invalid address identifier." }, { status: 400 });

  const context = await getCustomerAddressContext();
  if (!context.ok) {
    return NextResponse.json({ error: "Sign in with a customer account to edit addresses." }, { status: context.status });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Request body must be valid JSON." }, { status: 400 });
  }

  const parsed = parseCustomerAddressPayload(body);
  if (!parsed.valid) return NextResponse.json({ error: parsed.error }, { status: 400 });

  const address = parsed.value;
  const update: Record<string, unknown> = {
    label: address.label,
    recipient_name: address.recipientName,
    phone: address.phone,
    address_line: address.addressLine,
    address_line2: address.addressLine2,
    city: address.city,
    state: address.state,
    country: address.country,
    latitude: address.latitude,
    longitude: address.longitude,
  };
  if (!address.isDefault) update.is_default = false;

  const { data, error } = await context.supabase
    .from("addresses")
    .update(update)
    .eq("id", addressId)
    .eq("user_id", context.user.id)
    .select(CUSTOMER_ADDRESS_SELECT)
    .maybeSingle();

  if (error) {
    console.error("Customer address update failed:", error.message);
    return NextResponse.json({ error: "Unable to update this address." }, { status: getAddressMutationStatus(error.message, error.code) });
  }
  if (!data) return NextResponse.json({ error: "Address not found." }, { status: 404 });

  if (address.isDefault) {
    const { error: defaultError } = await context.supabase.rpc("set_customer_default_address", {
      p_address_id: addressId,
    });
    if (defaultError) {
      console.error("Customer address default update failed:", defaultError.message);
      return NextResponse.json({ error: "Address details were saved, but the default address could not be changed." }, { status: 409 });
    }
  }

  const { data: saved, error: readError } = await context.supabase
    .from("addresses")
    .select(CUSTOMER_ADDRESS_SELECT)
    .eq("id", addressId)
    .eq("user_id", context.user.id)
    .single();

  if (readError || !saved) return NextResponse.json({ error: "Address updated, but could not be reloaded." }, { status: 500 });
  return NextResponse.json({ data: saved }, { headers: { "Cache-Control": "private, no-store" } });
}

export async function DELETE(request: NextRequest, { params }: RouteContext) {
  if (!isSameOriginAddressMutation(request)) {
    return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  }

  const { addressId } = await params;
  if (!isAddressUuid(addressId)) return NextResponse.json({ error: "Invalid address identifier." }, { status: 400 });

  const context = await getCustomerAddressContext();
  if (!context.ok) {
    return NextResponse.json({ error: "Sign in with a customer account to delete addresses." }, { status: context.status });
  }

  const { data, error } = await context.supabase
    .from("addresses")
    .delete()
    .eq("id", addressId)
    .eq("user_id", context.user.id)
    .select("id")
    .maybeSingle();

  if (error) {
    console.error("Customer address deletion failed:", error.message);
    return NextResponse.json({ error: "Unable to delete this address." }, { status: 500 });
  }
  if (!data) return NextResponse.json({ error: "Address not found." }, { status: 404 });
  return NextResponse.json({ success: true });
}
