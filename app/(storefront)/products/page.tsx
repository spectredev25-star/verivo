
import Image from "next/image";
import Link from "next/link";
import { cookies } from "next/headers";
import { createClient } from "@/libs/supabase/server";
import { resolveProductImageUrl } from "@/libs/api/public-products";

export default async function ProductsPage() {
  const cookieStore = await cookies();
  const supabase = createClient(cookieStore);

  const { data: products, error } = await supabase
    .from("products")
    .select(`
      id,
      name,
      slug,
      description,
      price,
      currency,
      stock_quantity,
      created_at,
      stores!inner (
        id,
        name,
        status
      ),
      product_images (
        image_url,
        alt_text,
        display_order
      ),
      categories (
        id,
        name,
        slug
      )
    `)
    .eq("status", "active")
    .eq("stores.status", "active")
    .gt("stock_quantity", 0)
    .order("created_at", { ascending: false })
    .range(0, 23);

  if (error) {
    console.error("Unable to load products:", error);
    throw new Error("Unable to load products. Please try again later.");
  }

  const visibleProducts = await Promise.all((products ?? []).map(async (product) => {
    const orderedImages = [...(product.product_images ?? [])].sort((a, b) => a.display_order - b.display_order);
    const primary = orderedImages[0];
    return { ...product, resolvedImageUrl: primary ? await resolveProductImageUrl(supabase, primary.image_url) : null };
  }));

  const formatPrice = (price: number, currency: string) =>
    new Intl.NumberFormat("en-NG", {
      style: "currency",
      currency,
      maximumFractionDigits: 2,
    }).format(price);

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

          <nav className="hidden items-center gap-8 text-sm text-[#A8A29A] md:flex">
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

          <Link
            href="/register"
            className="rounded-full bg-[#D4AF37] px-4 py-2 text-sm font-semibold text-[#0b1120] transition hover:bg-[#B8962E]"
          >
            Create account
          </Link>
        </div>
      </header>

      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#E5C76B]">
              Browse
            </p>
            <h1 className="mt-2 text-3xl font-bold text-[#F5F1E8] sm:text-4xl">
              Explore products
            </h1>
            <p className="mt-3 max-w-xl text-sm leading-6 text-[#A8A29A]">
              Discover products from stores on Verivo.
            </p>
          </div>

          <div className="w-fit rounded-full border border-[#292621] bg-[#111827] px-4 py-2 text-sm text-[#A8A29A]">
            {visibleProducts.length} {visibleProducts.length === 1 ? "product" : "products"}{" "}
            loaded
          </div>
        </div>

        {visibleProducts.length === 0 ? (
          <div className="mt-10 rounded-3xl border border-[#292621] bg-[#111827] px-6 py-16 text-center">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-[#D4AF37]/10 text-2xl text-[#E5C76B]">
              V
            </div>

            <h2 className="mt-5 text-xl font-semibold">
              No products available yet
            </h2>

            <p className="mx-auto mt-3 max-w-md text-sm leading-6 text-[#A8A29A]">
              New products from approved stores will appear here when they
              become available.
            </p>

            <Link
              href="/"
              className="mt-6 inline-flex rounded-full bg-[#D4AF37] px-5 py-3 text-sm font-semibold text-[#0b1120] transition hover:bg-[#B8962E]"
            >
              Back home
            </Link>
          </div>
        ) : (
          <div className="mt-8 grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
            {visibleProducts.map((product) => {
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

              const image = images[0];
              const inStock = product.stock_quantity > 0;

              return (
                <article
                  key={product.id}
                  className="group overflow-hidden rounded-3xl border border-[#292621] bg-[#111827] transition duration-300 hover:-translate-y-1 hover:border-[#E5C76B]/50"
                >
                  <Link
                    href={`/products/${product.slug}`}
                    aria-label={`View ${product.name}`}
                    className="relative flex h-56 items-center justify-center overflow-hidden bg-gradient-to-br from-[#D4AF37]/15 via-[#111827] to-[#0b1120]"
                  >
                    {product.resolvedImageUrl ? (
                      <Image
                        src={product.resolvedImageUrl}
                        alt={image.alt_text || product.name}
                        fill
                        sizes="(max-width: 640px) 100vw, (max-width: 1280px) 50vw, 33vw"
                        unoptimized
                        className="object-contain p-4 transition duration-300 group-hover:scale-105"
                      />
                    ) : (
                      <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-[#E5C76B]/20 bg-[#D4AF37]/10 text-2xl font-bold text-[#E5C76B]">
                        V
                      </div>
                    )}
                  </Link>

                  <div className="p-5">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <span
                        className={`rounded-full px-2 py-1 text-[10px] font-semibold uppercase tracking-[0.12em] ${
                          inStock
                            ? "bg-emerald-500/10 text-emerald-400"
                            : "bg-red-500/10 text-red-400"
                        }`}
                      >
                        {inStock ? "In stock" : "Out of stock"}
                      </span>

                      <span className="text-xs text-[#A8A29A]">
                        {store.name}
                      </span>
                    </div>

                    {category && (
                      <p className="mt-3 text-xs text-[#E5C76B]">
                        {category.name}
                      </p>
                    )}

                    <h2 className="mt-3 text-xl font-semibold text-[#F5F1E8] transition group-hover:text-[#E5C76B]">
                      {product.name}
                    </h2>

                    <p className="mt-2 min-h-12 text-sm leading-6 text-[#A8A29A]">
                      {product.description || "No description available yet."}
                    </p>

                    <div className="mt-5 flex items-center justify-between gap-3 border-t border-[#292621] pt-4">
                      <span className="text-lg font-bold text-[#E5C76B]">
                        {formatPrice(Number(product.price), product.currency)}
                      </span>

                      <Link
                        href={`/products/${product.slug}`}
                        className="rounded-full border border-[#E5C76B]/30 px-4 py-2 text-xs font-semibold text-[#E5C76B] transition hover:bg-[#D4AF37]/10"
                      >
                        View item
                      </Link>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {visibleProducts.length === 24 && (
          <p className="mt-8 text-center text-sm text-[#A8A29A]">
            Showing the latest 24 products.
          </p>
        )}
      </section>

      <footer className="border-t border-[#292621]">
        <div className="mx-auto max-w-7xl px-4 py-6 text-sm text-[#A8A29A] sm:px-6 lg:px-8">
          © 2026 Verivo. Built for trusted commerce.
        </div>
      </footer>
    </main>
  );
}
