import { NextRequest, NextResponse } from "next/server";
import { getCustomerCartContext, isSameOriginMutation } from "@/libs/api/customer-cart";
import { getCartMutationStatus, parseCartAddPayload } from "@/libs/api/customer-cart-validation";
import { resolveProductImageUrl } from "@/libs/api/public-products";

export const dynamic = "force-dynamic";

type CartProduct = {
  id: string;
  name: string;
  slug: string;
  price: string | number;
  currency: string;
  stock_quantity: number;
  status: string;
  stores: { id: string; name: string; slug: string; status: string } | null;
  product_images: { image_url: string; alt_text: string | null; display_order: number }[];
};

export async function GET() {
  const context = await getCustomerCartContext();
  if (!context.ok) {
    return NextResponse.json({ error: "You must be signed in as a customer to view your cart." }, { status: context.status });
  }

  const { data: cart, error } = await context.supabase
    .from("customer_carts")
    .select(`
      id,
      customer_cart_items (
        id,
        product_id,
        quantity,
        products (
          id, name, slug, price, currency, stock_quantity, status,
          stores ( id, name, slug, status ),
          product_images ( image_url, alt_text, display_order )
        )
      )
    `)
    .eq("customer_id", context.user.id)
    .maybeSingle();

  if (error) {
    console.error("Customer cart retrieval failed:", error.message);
    return NextResponse.json({ error: "Unable to load your cart right now." }, { status: 500 });
  }

  const rows = (cart?.customer_cart_items ?? []) as unknown as {
    id: string;
    product_id: string;
    quantity: number;
    products: CartProduct | null;
  }[];

  const items = await Promise.all(rows.map(async (row) => {
    const product = row.products;
    const store = product?.stores ?? null;
    const images = [...(product?.product_images ?? [])].sort((a, b) => a.display_order - b.display_order);
    const imageUrl = product && images[0]
      ? await resolveProductImageUrl(context.supabase, images[0].image_url)
      : null;
    const available = Boolean(
      product &&
      store &&
      product.status === "active" &&
      store.status === "active" &&
      product.stock_quantity > 0 &&
      row.quantity <= product.stock_quantity
    );

    let availabilityMessage: string | null = null;
    if (!product || !store || product.status !== "active" || store.status !== "active" || product.stock_quantity < 1) {
      availabilityMessage = "This product is no longer available.";
    } else if (row.quantity > product.stock_quantity) {
      availabilityMessage = `Only ${product.stock_quantity} unit(s) currently available.`;
    }

    return {
      id: row.id,
      productId: row.product_id,
      quantity: row.quantity,
      available,
      availabilityMessage,
      product: product ? {
        id: product.id,
        name: product.name,
        slug: product.slug,
        price: Number(product.price),
        currency: product.currency,
        stockQuantity: product.stock_quantity,
        imageUrl,
        store: store ? { id: store.id, name: store.name, slug: store.slug } : null,
      } : null,
    };
  }));

  const grouped = new Map<string, {
    key: string;
    vendor: { id: string; name: string; slug: string } | null;
    items: typeof items;
  }>();

  for (const item of items) {
    const vendor = item.product?.store ?? null;
    const key = vendor?.id ?? `unavailable-${item.id}`;
    const group = grouped.get(key) ?? { key, vendor, items: [] as typeof items };
    group.items.push(item);
    grouped.set(key, group);
  }

  const groups = [...grouped.values()].map((group) => ({
    ...group,
    subtotal: group.items.reduce((sum, item) => (
      item.available && item.product ? sum + item.product.price * item.quantity : sum
    ), 0),
    canCheckout: group.items.length > 0 && group.items.every((item) => item.available),
  }));

  return NextResponse.json({
    data: {
      id: cart?.id ?? null,
      items,
      groups,
      itemCount: items.reduce((sum, item) => sum + item.quantity, 0),
      subtotal: items.reduce((sum, item) => (
        item.available && item.product ? sum + item.product.price * item.quantity : sum
      ), 0),
      unavailableCount: items.filter((item) => !item.available).length,
    },
  });
}

export async function POST(request: NextRequest) {
  if (!isSameOriginMutation(request)) {
    return NextResponse.json({ error: "Cross-origin cart requests are not allowed." }, { status: 403 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "A valid JSON request body is required." }, { status: 400 });
  }

  const parsed = parseCartAddPayload(body);
  if (!parsed.valid) {
    return NextResponse.json({ error: parsed.error }, { status: 400 });
  }

  const context = await getCustomerCartContext();
  if (!context.ok) {
    return NextResponse.json({ error: "You must be signed in as a customer to add items." }, { status: context.status });
  }

  const { data, error } = await context.supabase.rpc("add_customer_cart_item", {
    p_product_id: parsed.value.productId,
    p_quantity: parsed.value.quantity,
  });

  if (error) {
    const status = getCartMutationStatus(error.message);
    return NextResponse.json({
      error: status === 500 ? "Unable to add this item right now." : error.message,
    }, { status });
  }

  return NextResponse.json({ success: true, itemId: data }, { status: 201 });
}
