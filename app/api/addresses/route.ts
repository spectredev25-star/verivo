import { NextRequest, NextResponse } from "next/server";
import {
  CUSTOMER_ADDRESS_SELECT,
  getCustomerAddressContext,
  isSameOriginAddressMutation,
} from "@/libs/api/customer-addresses";
import {
  getAddressMutationStatus,
  parseCustomerAddressPayload,
} from "@/libs/api/customer-address-validation";

export const dynamic = "force-dynamic";

export async function GET() {
  const context = await getCustomerAddressContext();
  if (!context.ok) {
    return NextResponse.json({ error: "Sign in with a customer account to view saved addresses." }, { status: context.status });
  }

  const { data, error } = await context.supabase
    .from("addresses")
    .select(CUSTOMER_ADDRESS_SELECT)
    .eq("user_id", context.user.id)
    .order("is_default", { ascending: false })
    .order("updated_at", { ascending: false });

  if (error) {
    console.error("Customer address retrieval failed:", error.message);
    return NextResponse.json({ error: "Unable to load your saved addresses." }, { status: 500 });
  }

  return NextResponse.json({ data: data ?? [] }, { headers: { "Cache-Control": "private, no-store" } });
}

export async function POST(request: NextRequest) {
  if (!isSameOriginAddressMutation(request)) {
    return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  }

  const context = await getCustomerAddressContext();
  if (!context.ok) {
    return NextResponse.json({ error: "Sign in with a customer account to save an address." }, { status: context.status });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Request body must be valid JSON." }, { status: getAddressMutationStatus(error?.message ?? "Invalid address", error?.code) });
  }

  const parsed = parseCustomerAddressPayload(body);
  if (!parsed.valid) return NextResponse.json({ error: parsed.error }, { status: 400 });

  const address = parsed.value;
  const { data, error } = await context.supabase
    .from("addresses")
    .insert({
      user_id: context.user.id,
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
      is_default: false,
    })
    .select(CUSTOMER_ADDRESS_SELECT)
    .single();

  if (error || !data) {
    console.error("Customer address creation failed:", error?.message);
    return NextResponse.json({ error: "Unable to save this address. Check the details and try again." }, { status: 400 });
  }

  if (address.isDefault) {
    const { error: defaultError } = await context.supabase.rpc("set_customer_default_address", {
      p_address_id: data.id,
    });

    if (defaultError) {
      await context.supabase.from("addresses").delete().eq("id", data.id).eq("user_id", context.user.id);
      console.error("Setting newly created customer address as default failed:", defaultError.message);
      return NextResponse.json({ error: "The address could not be designated as default. Please try again." }, { status: 409 });
    }
  }

  const { data: saved, error: readError } = await context.supabase
    .from("addresses")
    .select(CUSTOMER_ADDRESS_SELECT)
    .eq("id", data.id)
    .eq("user_id", context.user.id)
    .single();

  if (readError || !saved) {
    return NextResponse.json({ error: "Address saved, but could not be reloaded." }, { status: 500 });
  }

  return NextResponse.json({ data: saved }, { status: 201, headers: { "Cache-Control": "private, no-store" } });
}
