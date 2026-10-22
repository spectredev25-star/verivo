// app/api/vendor/products/[productId]/route.ts

import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { createClient } from "@/libs/supabase/server";

export const dynamic = "force-dynamic";

type ProductStatus = "draft" | "active" | "archived";
type SupabaseClient = Awaited<ReturnType<typeof createClient>>;

const VALID_STATUSES: ProductStatus[] = [
  "draft",
  "active",
  "archived",
];

function jsonError(message: string, status = 400) {
  return NextResponse.json({ error: message }, { status });
}

function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function parsePositivePrice(value: unknown): number | null {
  const price =
    typeof value === "number"
      ? value
      : typeof value === "string" && value.trim() !== ""
        ? Number(value)
        : NaN;

  return Number.isFinite(price) && price > 0 ? price : null;
}

function parseStock(value: unknown): number | null {
  const stock =
    typeof value === "number"
      ? value
      : typeof value === "string" && value.trim() !== ""
        ? Number(value)
        : NaN;

  return Number.isInteger(stock) && stock >= 0 ? stock : null;
}

async function readBody(request: NextRequest): Promise<
  | { body: Record<string, unknown> }
  | { error: string }
> {
  try {
    const body: unknown = await request.json();

    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return { error: "Request body must be a JSON object." };
    }

    return { body: body as Record<string, unknown> };
  } catch {
    return { error: "Invalid JSON request body." };
  }
}

async function getVendorContext() {
  const cookieStore = await cookies();
  const supabase = await createClient(cookieStore);

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return {
      response: jsonError("You must be logged in.", 401),
    };
  }

  const { data: role, error: roleError } = await supabase
    .from("user_roles")
    .select("role")
    .eq("user_id", user.id)
    .maybeSingle();

  if (roleError) {
    console.error("Vendor role lookup failed:", roleError);
    return {
      response: jsonError("Unable to verify vendor access.", 500),
    };
  }

  if (role?.role !== "vendor") {
    return {
      response: jsonError("Vendor access is required.", 403),
    };
  }

  const { data: store, error: storeError } = await supabase
    .from("stores")
    .select("id, status")
    .eq("owner_id", user.id)
    .maybeSingle();

  if (storeError) {
    console.error("Store lookup failed:", storeError);
    return {
      response: jsonError("Unable to load your store.", 500),
    };
  }

  if (!store) {
    return {
      response: jsonError("No vendor store was found.", 404),
    };
  }

  if (store.status !== "active") {
    return {
      response: jsonError(
        "Your store must be active to manage products.",
        403
      ),
    };
  }

  return { supabase, store };
}

async function validateActiveCategory(
  supabase: SupabaseClient,
  categoryId: string
): Promise<
  | { category: { id: string } }
  | { error: string; status: number }
> {
  const { data: category, error } = await supabase
    .from("categories")
    .select("id")
    .eq("id", categoryId)
    .eq("is_active", true)
    .maybeSingle();

  if (error) {
    console.error("Category lookup failed:", error);
    return {
      error: "Unable to validate the category.",
      status: 500,
    };
  }

  if (!category || typeof category.id !== "string") {
    return {
      error: "The selected category is unavailable.",
      status: 400,
    };
  }

  return { category: { id: category.id } };
}

type RouteContext = {
  params: Promise<{ productId: string }>;
};

async function getProductId(context: RouteContext) {
  const { productId } = await context.params;

  // Product IDs in this project are UUIDs.
  const uuidPattern =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

  if (!uuidPattern.test(productId)) {
    return null;
  }

  return productId;
}

/**
 * GET /api/vendor/products/[productId]
 * Retrieves one product belonging to the authenticated vendor.
 */
export async function GET(
  _request: NextRequest,
  context: RouteContext
) {
  const vendor = await getVendorContext();

  if ("response" in vendor) {
    return vendor.response;
  }

  const productId = await getProductId(context);

  if (!productId) {
    return jsonError("Invalid product ID.", 400);
  }

  const { data: product, error } = await vendor.supabase
    .from("products")
    .select(`
      *,
      category:categories (
        id,
        name,
        slug
      ),
      product_images (
        id,
        image_url,
        alt_text,
        display_order,
        created_at
      )
    `)
    .eq("id", productId)
    .eq("store_id", vendor.store.id)
    .maybeSingle();

  if (error) {
    console.error("Product lookup failed:", error);
    return jsonError("Unable to load this product.", 500);
  }

  if (!product) {
    return jsonError(
      "Product not found or you do not have permission to view it.",
      404
    );
  }

  return NextResponse.json({ product });
}

/**
 * PATCH /api/vendor/products/[productId]
 * Updates a product belonging to the authenticated vendor.
 */
export async function PATCH(
  request: NextRequest,
  context: RouteContext
) {
  const vendor = await getVendorContext();

  if ("response" in vendor) {
    return vendor.response;
  }

  const productId = await getProductId(context);

  if (!productId) {
    return jsonError("Invalid product ID.", 400);
  }

  const parsed = await readBody(request);

  if ("error" in parsed) {
    return jsonError(parsed.error);
  }

  const body = parsed.body;

  const updates: {
    name?: string;
    slug?: string;
    description?: string | null;
    price?: number;
    stock_quantity?: number;
    category_id?: string | null;
    status?: ProductStatus;
  } = {};

  if (Object.hasOwn(body, "name")) {
    if (typeof body.name !== "string") {
      return jsonError("Product name must be text.");
    }

    const name = body.name.trim();

    if (name.length < 2 || name.length > 150) {
      return jsonError(
        "Product name must be between 2 and 150 characters."
      );
    }

    const slug = slugify(name);

    if (!slug) {
      return jsonError("Please provide a valid product name.");
    }

    updates.name = name;
    updates.slug = slug;
  }

  if (Object.hasOwn(body, "description")) {
    if (
      body.description !== null &&
      typeof body.description !== "string"
    ) {
      return jsonError("Description must be text or null.");
    }

    const description =
      typeof body.description === "string"
        ? body.description.trim()
        : "";

    if (description.length > 5000) {
      return jsonError("Description cannot exceed 5000 characters.");
    }

    updates.description = description || null;
  }

  if (Object.hasOwn(body, "price")) {
    const price = parsePositivePrice(body.price);

    if (price === null) {
      return jsonError("Price must be greater than zero.");
    }

    updates.price = price;
  }

  if (Object.hasOwn(body, "stock_quantity")) {
    const stock = parseStock(body.stock_quantity);

    if (stock === null) {
      return jsonError(
        "Stock quantity must be a non-negative integer."
      );
    }

    updates.stock_quantity = stock;
  }

  if (Object.hasOwn(body, "category_id")) {
    if (body.category_id === null || body.category_id === "") {
      updates.category_id = null;
    } else if (typeof body.category_id === "string") {
      const categoryResult = await validateActiveCategory(
        vendor.supabase,
        body.category_id
      );

      if ("error" in categoryResult) {
        return jsonError(
          categoryResult.error,
          categoryResult.status
        );
      }

      const validatedCategoryId = categoryResult.category.id;

      if (typeof validatedCategoryId !== "string") {
        return jsonError("The selected category is unavailable.");
      }

      updates.category_id = validatedCategoryId;
    } else {
      return jsonError("Invalid category ID.");
    }
  }

  if (Object.hasOwn(body, "status")) {
    if (
      typeof body.status !== "string" ||
      !VALID_STATUSES.includes(body.status as ProductStatus)
    ) {
      return jsonError(
        "Status must be draft, active, or archived."
      );
    }

    updates.status = body.status as ProductStatus;
  }

  if (Object.keys(updates).length === 0) {
    return jsonError("No product fields were provided to update.");
  }

  const { data: product, error } = await vendor.supabase
    .from("products")
    .update(updates)
    .eq("id", productId)
    .eq("store_id", vendor.store.id)
    .select("*")
    .maybeSingle();

  if (error) {
    console.error("Product update failed:", error);

    if (error.code === "23505") {
      return jsonError(
        "A product with this name already exists in your store.",
        409
      );
    }

    return jsonError("Unable to update this product.", 500);
  }

  if (!product) {
    return jsonError(
      "Product not found or you do not have permission to edit it.",
      404
    );
  }

  return NextResponse.json({
    message: "Product updated successfully.",
    product,
  });
}

/**
 * DELETE /api/vendor/products/[productId]
 * Deletes one product belonging to the authenticated vendor.
 */
export async function DELETE(
  _request: NextRequest,
  context: RouteContext
) {
  const vendor = await getVendorContext();

  if ("response" in vendor) {
    return vendor.response;
  }

  const productId = await getProductId(context);

  if (!productId) {
    return jsonError("Invalid product ID.", 400);
  }

  const { data: product, error } = await vendor.supabase
    .from("products")
    .delete()
    .eq("id", productId)
    .eq("store_id", vendor.store.id)
    .select("id")
    .maybeSingle();

  if (error) {
    console.error("Product deletion failed:", error);

    if (error.code === "23503") {
      return jsonError(
        "This product cannot be deleted because other records depend on it.",
        409
      );
    }

    return jsonError("Unable to delete this product.", 500);
  }

  if (!product) {
    return jsonError(
      "Product not found or you do not have permission to delete it.",
      404
    );
  }

  return NextResponse.json({
    message: "Product deleted successfully.",
    productId: product.id,
  });
}