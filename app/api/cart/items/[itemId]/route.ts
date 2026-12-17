import { NextRequest, NextResponse } from "next/server";
import { getCustomerCartContext, isSameOriginMutation } from "@/libs/api/customer-cart";
import { getCartMutationStatus, isCartUuid, parseCartQuantityPayload } from "@/libs/api/customer-cart-validation";

export const dynamic = "force-dynamic";

type RouteContext = { params: Promise<{ itemId: string }> };

export async function PATCH(request: NextRequest, context: RouteContext) {
  if (!isSameOriginMutation(request)) {
    return NextResponse.json({ error: "Cross-origin cart requests are not allowed." }, { status: 403 });
  }

  const { itemId } = await context.params;
  if (!isCartUuid(itemId)) {
    return NextResponse.json({ error: "A valid cart item is required." }, { status: 400 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "A valid JSON request body is required." }, { status: 400 });
  }

  const parsed = parseCartQuantityPayload(body);
  if (!parsed.valid) {
    return NextResponse.json({ error: parsed.error }, { status: 400 });
  }

  const customer = await getCustomerCartContext();
  if (!customer.ok) {
    return NextResponse.json({ error: "You must be signed in as a customer to update your cart." }, { status: customer.status });
  }

  const { data, error } = await customer.supabase.rpc("set_customer_cart_item_quantity", {
    p_cart_item_id: itemId,
    p_quantity: parsed.quantity,
  });

  if (error) {
    const status = getCartMutationStatus(error.message);
    return NextResponse.json({
      error: status === 500 ? "Unable to update this cart item right now." : error.message,
    }, { status });
  }

  return NextResponse.json({ success: true, itemId: data });
}

export async function DELETE(request: NextRequest, context: RouteContext) {
  if (!isSameOriginMutation(request)) {
    return NextResponse.json({ error: "Cross-origin cart requests are not allowed." }, { status: 403 });
  }

  const { itemId } = await context.params;
  if (!isCartUuid(itemId)) {
    return NextResponse.json({ error: "A valid cart item is required." }, { status: 400 });
  }

  const customer = await getCustomerCartContext();
  if (!customer.ok) {
    return NextResponse.json({ error: "You must be signed in as a customer to update your cart." }, { status: customer.status });
  }

  const { data, error } = await customer.supabase.rpc("remove_customer_cart_item", {
    p_cart_item_id: itemId,
  });

  if (error) {
    const status = getCartMutationStatus(error.message);
    return NextResponse.json({
      error: status === 500 ? "Unable to remove this cart item right now." : error.message,
    }, { status });
  }

  if (!data) {
    return NextResponse.json({ error: "Cart item not found." }, { status: 404 });
  }

  return NextResponse.json({ success: true });
}
