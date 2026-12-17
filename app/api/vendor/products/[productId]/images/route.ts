import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { createClient } from "@/libs/supabase/server";
import { createAdminClient } from "@/libs/supabase/admin";
import {
  detectProductImageType,
  MAX_PRODUCT_IMAGE_BYTES,
} from "@/libs/api/product-image-validation";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type RouteContext = { params: Promise<{ productId: string }> };

function jsonError(message: string, status: number) {
  return NextResponse.json({ error: message }, { status });
}

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export async function POST(request: NextRequest, context: RouteContext) {
  const origin = request.headers.get("origin");
  if (!origin) {
    return jsonError("A same-origin request is required.", 403);
  }
  try {
    if (new URL(origin).origin !== request.nextUrl.origin) {
      return jsonError("Cross-origin upload requests are not allowed.", 403);
    }
  } catch {
    return jsonError("Invalid request origin.", 403);
  }

  const { productId } = await context.params;
  if (!UUID_PATTERN.test(productId)) {
    return jsonError("Invalid product ID.", 400);
  }

  const cookieStore = await cookies();
  const supabase = createClient(cookieStore);
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return jsonError("You must be logged in.", 401);
  }

  const { data: role, error: roleError } = await supabase
    .from("user_roles")
    .select("role")
    .eq("user_id", user.id)
    .maybeSingle();

  if (roleError) {
    console.error("Product image role lookup failed:", roleError.message);
    return jsonError("Unable to verify vendor access.", 500);
  }
  if (role?.role !== "vendor") {
    return jsonError("Vendor access is required.", 403);
  }

  const { data: store, error: storeError } = await supabase.rpc("get_my_store_summary");

  if (storeError) {
    console.error("Product image store lookup failed:", storeError.message);
    return jsonError("Unable to verify your store.", 500);
  }
  if (!store || store.status !== "active") {
    return jsonError("An active vendor store is required.", 403);
  }

  const { data: product, error: productError } = await supabase
    .from("products")
    .select("id, store_id")
    .eq("id", productId)
    .eq("store_id", store.id)
    .maybeSingle();

  if (productError) {
    console.error("Product ownership lookup failed:", productError.message);
    return jsonError("Unable to verify product ownership.", 500);
  }
  if (!product) {
    return jsonError("Product not found or access denied.", 404);
  }

  const { data: uploadAllowed, error: rateLimitError } = await supabase.rpc(
    "consume_product_image_upload_rate_limit",
  );

  if (rateLimitError) {
    console.error("Product image upload rate-limit check failed:", rateLimitError.message);
    return jsonError("Unable to validate upload permission. Please try again.", 500);
  }
  if (!uploadAllowed) {
    return jsonError("Upload limit reached. Please wait ten minutes before uploading more images.", 429);
  }

  const declaredLength = Number(request.headers.get("content-length") ?? "0");
  if (declaredLength > MAX_PRODUCT_IMAGE_BYTES + 64 * 1024) {
    return jsonError("Image must be 4 MB or smaller.", 413);
  }

  const { count, error: countError } = await supabase
    .from("product_images")
    .select("id", { count: "exact", head: true })
    .eq("product_id", productId);

  if (countError) {
    console.error("Product image count failed:", countError.message);
    return jsonError("Unable to validate image capacity.", 500);
  }
  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return jsonError("Invalid image upload request.", 400);
  }

  const file = formData.get("file");
  if (!(file instanceof File)) {
    return jsonError("Choose an image to upload.", 400);
  }
  if (file.size < 1 || file.size > MAX_PRODUCT_IMAGE_BYTES) {
    return jsonError("Image must be between 1 byte and 4 MB.", 413);
  }

  const bytes = new Uint8Array(await file.arrayBuffer());
  const detected = detectProductImageType(bytes);
  if (!detected || file.type !== detected.mime) {
    return jsonError("Only valid JPEG, PNG, and WebP images are accepted.", 422);
  }

  const altInput = formData.get("alt_text");
  const altText =
    typeof altInput === "string" ? altInput.trim().slice(0, 200) : "";
  const objectPath = `${user.id}/${product.id}/${crypto.randomUUID()}.${detected.extension}`;

  let adminClient;
  try {
    adminClient = createAdminClient();
  } catch {
    console.error("Product image upload service is missing server-side configuration.");
    return jsonError("Product image uploads are not configured yet.", 503);
  }

  const { error: uploadError } = await adminClient.storage
    .from("product-images")
    .upload(objectPath, bytes, {
      contentType: detected.mime,
      cacheControl: "3600",
      upsert: false,
    });

  if (uploadError) {
    console.error("Product image storage upload failed:", uploadError.message);
    return jsonError("Unable to upload this image. Please try again.", 500);
  }

  const { data: image, error: imageError } = await adminClient
    .from("product_images")
    .insert({
      product_id: product.id,
      image_url: objectPath,
      alt_text: altText || null,
      display_order: count ?? 0,
    })
    .select("id, image_url, alt_text, display_order")
    .single();

  if (imageError) {
    console.error("Product image record creation failed:", imageError.message);
    const { error: cleanupError } = await adminClient.storage
      .from("product-images")
      .remove([objectPath]);
    if (cleanupError) {
      console.error("Orphaned product image cleanup failed:", cleanupError.message);
    }
    return jsonError("Image could not be attached to this product.", 500);
  }

  return NextResponse.json(
    { message: "Product image uploaded successfully.", image },
    { status: 201 },
  );
}
