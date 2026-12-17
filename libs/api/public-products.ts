import "server-only";

import { cookies } from "next/headers";
import { createClient } from "@/libs/supabase/server";
import type { ProductDiscoveryParams, ProductSort } from "@/libs/api/product-discovery";

type PublicProductOptions = Partial<ProductDiscoveryParams> & {
  limit?: number;
  page?: number;
  query?: string;
  category?: string;
};

export async function resolveProductImageUrl(
  supabase: Awaited<ReturnType<typeof createClient>>,
  storedValue: string | null | undefined,
): Promise<string | null> {
  if (!storedValue) return null;

  // Preserve legacy externally hosted product images, but reject unsafe schemes.
  if (/^https?:\/\//i.test(storedValue)) {
    try {
      const parsed = new URL(storedValue);
      return parsed.protocol === "https:" || parsed.protocol === "http:"
        ? parsed.toString()
        : null;
    } catch {
      return null;
    }
  }

  // New product images are stored as object paths in a private bucket.
  const { data, error } = await supabase.storage
    .from("product-images")
    .createSignedUrl(storedValue, 60 * 60);

  if (error) {
    console.error("Product image URL could not be signed:", error.message);
    return null;
  }

  return data.signedUrl;
}

export async function getPublicProducts(options: PublicProductOptions = {}) {
  const cookieStore = await cookies();
  const supabase = createClient(cookieStore);

  // The route validates these values; these bounds also protect direct server callers.
  const limit = Math.min(24, Math.max(1, Math.trunc(options.limit ?? 8)));
  const page = Math.min(1_000, Math.max(1, Math.trunc(options.page ?? 1)));
  const sort: ProductSort = options.sort ?? "newest";
  const from = (page - 1) * limit;

  let query = supabase
    .from("products")
    .select(
      `
        id,
        name,
        slug,
        description,
        price,
        currency,
        stock_quantity,
        created_at,
        stores!inner ( id, name, status ),
        product_images ( image_url, alt_text, display_order ),
        categories${options.category ? "!inner" : ""} ( id, name, slug, is_active )
      `,
      { count: "exact" },
    )
    .eq("status", "active")
    .eq("stores.status", "active")
    .gt("stock_quantity", 0);

  const search = options.query?.trim().slice(0, 100);
  if (search) {
    // Escape LIKE wildcards so user input is treated as literal text.
    const escaped = search.replace(/[\\%_]/g, "\\const escaped = search.replace(/[\\\\%_]/g, "\\\\$&");");
    query = query.ilike("name", `%${escaped}%`);
  }

  if (options.category) {
    query = query.eq("categories.slug", options.category.slice(0, 80)).eq("categories.is_active", true);
  }

  // Every ordering includes a unique tie-breaker so adjacent pages don't drift.
  switch (sort) {
    case "price_asc":
      query = query.order("price", { ascending: true }).order("id", { ascending: true });
      break;
    case "price_desc":
      query = query.order("price", { ascending: false }).order("id", { ascending: false });
      break;
    case "name_asc":
      query = query.order("name", { ascending: true }).order("id", { ascending: true });
      break;
    case "newest":
    default:
      query = query.order("created_at", { ascending: false }).order("id", { ascending: false });
      break;
  }

  const { data, error, count } = await query.range(from, from + limit - 1);

  if (error) {
    console.error("Public catalogue query failed:", error.message);
    return { products: [], count: 0, page, error: true };
  }

  const total = count ?? 0;
  const totalPages = Math.ceil(total / limit);
  if (totalPages > 0 && page > totalPages) {
    return getPublicProducts({ ...options, page: totalPages, limit, sort });
  }

  const products = await Promise.all(
    (data ?? []).map(async (product) => {
      const store = product.stores as unknown as {
        id: string;
        name: string;
        status: string;
      };
      const category = product.categories as unknown as {
        id: string;
        name: string;
        slug: string;
      } | null;
      const images = [...(product.product_images ?? [])].sort(
        (a, b) => a.display_order - b.display_order,
      );
      const primary = images[0];
      const imageUrl = primary
        ? await resolveProductImageUrl(supabase, primary.image_url)
        : null;

      return {
        id: product.id,
        name: product.name,
        slug: product.slug,
        description: product.description,
        price: Number(product.price),
        currency: product.currency,
        stock_quantity: product.stock_quantity,
        image_url: imageUrl,
        category,
        vendor: {
          id: store.id,
          name: store.name,
          // Active stores are activated only through the admin verification flow.
          verified: store.status === "active",
        },
        created_at: product.created_at,
      };
    }),
  );

  return { products, count: total, page, error: false };
}
