import { NextRequest, NextResponse } from "next/server";
import { getCustomerCartContext, isSameOriginMutation } from "@/libs/api/customer-cart";
import { getReservationHttpStatus, isOrderUuid } from "@/libs/api/inventory-reservation-validation";

export const dynamic = "force-dynamic";

type RouteContext = { params: Promise<{ orderId: string }> };

export async function POST(request: NextRequest, context: RouteContext) {
  if (!isSameOriginMutation(request)) {
    return NextResponse.json({ error: "Cross-origin reservation requests are not allowed." }, { status: 403 });
  }

  const { orderId } = await context.params;
  if (!isOrderUuid(orderId)) {
    return NextResponse.json({ error: "A valid order identifier is required." }, { status: 400 });
  }

  const customer = await getCustomerCartContext();
  if (!customer.ok) {
    return NextResponse.json({ error: "Sign in with a customer account to reserve inventory." }, { status: customer.status });
  }

  const { data, error } = await customer.supabase.rpc("reserve_order_inventory", {
    p_order_id: orderId,
  });

  if (error) {
    const status = getReservationHttpStatus(error.code);
    console.error("Order inventory reservation failed:", { code: error.code, message: error.message });
    const message = status === 500
      ? "Unable to reserve inventory right now."
      : status === 404
        ? "Order not found."
        : status === 403
          ? "You are not allowed to reserve inventory for this order."
          : "The requested inventory is no longer available or the order cannot be reserved.";
    return NextResponse.json({ error: message }, { status });
  }

  return NextResponse.json({ data }, { headers: { "Cache-Control": "private, no-store" } });
}
