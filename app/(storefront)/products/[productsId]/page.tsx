
import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { cookies } from "next/headers";
import { createClient } from "@/libs/supabase/server";
import { resolveProductImageUrl } from "@/libs/api/public-products";

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ productsId: string }>;
}) {
  const { productsId } = await params;
  const cookieStore = await cookies();
  const supabase = createClient(cookieStore);

  const { data: product, error } = await supabase
    .from("products")
    .select(`
      id,
      name,
      slug,
      description,
      price,
      currency,
      stock_quantity,
      product_images (
        image_url,
        alt_text,
        display_order
      ),
      categories (
        id,
        name,
        slug
      ),
      stores!inner (
        id,
        name,
        slug,
        status
      )
    `)
    .eq("slug", productsId)
    .eq("status", "active")
    .eq("stores.status", "active")
    .gt("stock_quantity", 0)
    .maybeSingle();

  if (error) {
    console.error("Unable to load product:", error);
    throw new Error("Unable to load this product.");
  }

  if (!product) {
    notFound();
  }

  const images = [...(product.product_images ?? [])].sort(
    (a, b) => a.display_order - b.display_order,
  );

  const primaryImage = images[0];
  const primaryImageUrl = primaryImage
    ? await resolveProductImageUrl(supabase, primaryImage.image_url)
    : null;
  const store = product.stores as unknown as {
    id: string;
    name: string;
    slug: string;
    status: string;
  };

  const category = product.categories as unknown as {
    id: string;
    name: string;
    slug: string;
  } | null;

  const price = new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: product.currency,
    maximumFractionDigits: 2,
  }).format(Number(product.price));

  const inStock = product.stock_quantity > 0;

  return (
    <main className="min-h-screen bg-[#0b1120] text-[#F5F1E8]">
      <header className="border-b border-[#292621] bg-[#0b1120]/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 sm:px-6 lg:px-8">
          <Link
            href="/"
            className="text-2xl font-bold tracking-tight text-[#E5C76B]"
          >
            Verivo
          </Link>

          <nav className="flex items-center gap-5 text-sm text-[#A8A29A]">
            <Link href="/" className="transition hover:text-[#F5F1E8]">
              Home
            </Link>
            <Link
              href="/products"
              className="font-medium text-[#F5F1E8]"
            >
              Shop
            </Link>
            <Link href="/login" className="transition hover:text-[#F5F1E8]">
              Login
            </Link>
          </nav>
        </div>
      </header>

      <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
        <Link
          href="/products"
          className="text-sm text-[#A8A29A] transition hover:text-[#E5C76B]"
        >
          ← Back to products
        </Link>

        <div className="mt-6 grid gap-8 lg:grid-cols-[1.1fr_0.9fr]">
          <div className="overflow-hidden rounded-[28px] border border-[#292621] bg-[#111827] p-4">
            <div className="relative flex min-h-[320px] items-center justify-center overflow-hidden rounded-[22px] bg-gradient-to-br from-[#D4AF37]/15 via-[#111827] to-[#0b1120] sm:min-h-[420px]">
              {primaryImageUrl ? (
                <Image
                  src={primaryImageUrl}
                  alt={primaryImage.alt_text || product.name}
                  fill
                  sizes="(max-width: 1024px) 100vw, 55vw"
                  className="object-contain p-4"
                  priority
                  unoptimized
                />
              ) : (
                <div className="px-6 text-center">
                  <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-2xl border border-[#E5C76B]/20 bg-[#D4AF37]/10">
                    <span className="text-3xl text-[#E5C76B]">V</span>
                  </div>
                  <p className="mt-4 text-sm text-[#A8A29A]">
                    Product image coming soon
                  </p>
                </div>
              )}
            </div>

            {images.length > 1 && (
              <p className="mt-4 text-sm text-[#A8A29A]">
                {images.length} product images available
              </p>
            )}
          </div>

          <div className="rounded-[28px] border border-[#292621] bg-[#111827] p-6 sm:p-8">
            <Link href={`/stores/${store.slug}`} className="text-xs font-semibold uppercase tracking-[0.2em] text-[#E5C76B] hover:text-[#F5F1E8]">
              {store.name} · View store
            </Link>

            {category && (
              <p className="mt-3 text-sm text-[#A8A29A]">
                {category.name}
              </p>
            )}

            <h1 className="mt-3 text-3xl font-bold leading-tight text-[#F5F1E8] sm:text-4xl">
              {product.name}
            </h1>

            <div className="mt-5 flex flex-wrap items-center gap-3">
              <span className="text-3xl font-black text-[#E5C76B]">
                {price}
              </span>

              <span
                className={`rounded-full px-3 py-1 text-xs font-semibold ${
                  inStock
                    ? "bg-emerald-500/10 text-emerald-400"
                    : "bg-red-500/10 text-red-400"
                }`}
              >
                {inStock ? "In stock" : "Out of stock"}
              </span>
            </div>

            <p className="mt-5 text-sm text-[#A8A29A]">
              {inStock
                ? `${product.stock_quantity} units available`
                : "This product is currently unavailable."}
            </p>

            <div className="mt-6 border-t border-[#292621] pt-6">
              <h2 className="text-sm font-semibold uppercase tracking-[0.15em] text-[#A8A29A]">
                Product description
              </h2>

              <p className="mt-3 whitespace-pre-line text-base leading-7 text-[#F5F1E8]">
                {product.description || "No description has been provided yet."}
              </p>
            </div>

            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <button
                type="button"
                disabled
                title="Cart functionality has not been implemented yet"
                className="cursor-not-allowed rounded-full bg-[#D4AF37]/50 px-5 py-3 text-sm font-semibold text-[#0b1120]/70"
              >
                Add to cart — coming soon
              </button>

              <Link
                href="/products"
                className="rounded-full border border-[#E5C76B]/40 px-5 py-3 text-center text-sm font-semibold text-[#F5F1E8] transition hover:border-[#E5C76B]"
              >
                Continue shopping
              </Link>
            </div>

            <div className="mt-8 rounded-2xl border border-[#292621] bg-[#0b1120] p-5">
              <h2 className="text-sm font-semibold uppercase tracking-[0.18em] text-[#A8A29A]">
                Seller information
              </h2>

              <Link href={`/stores/${store.slug}`} className="mt-3 inline-flex font-semibold text-[#F5F1E8] hover:text-[#E5C76B]">
                {store.name}
              </Link>

              <p className="mt-2 text-sm leading-6 text-[#A8A29A]">
                This product is listed by an active Verivo store.
              </p>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
