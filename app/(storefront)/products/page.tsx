import Image from "next/image";
import Link from "next/link";
import { cookies } from "next/headers";
import { createClient } from "@/libs/supabase/server";
import { getPublicProducts } from "@/libs/api/public-products";
import { parseProductDiscoveryParams } from "@/libs/api/product-discovery";
import StorefrontHeader from "@/components/storefront/storefront-header";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

function buildPageHref(
  page: number,
  filters: { query?: string; category?: string; sort: string; limit: number },
) {
  const params = new URLSearchParams();
  params.set("page", String(page));
  params.set("limit", String(filters.limit));
  if (filters.query) params.set("q", filters.query);
  if (filters.category) params.set("category", filters.category);
  if (filters.sort !== "newest") params.set("sort", filters.sort);
  return `/products?${params.toString()}`;
}

export default async function ProductsPage({ searchParams }: { searchParams: SearchParams }) {
  const rawParams = await searchParams;
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(rawParams)) {
    if (typeof value === "string") params.set(key, value);
  }
  const parsed = parseProductDiscoveryParams(params);

  const cookieStore = await cookies();
  const supabase = createClient(cookieStore);
  const { data: categories, error: categoryError } = await supabase
    .from("categories")
    .select("id, name, slug")
    .eq("is_active", true)
    .order("name", { ascending: true });

  if (categoryError) console.error("Unable to load product categories:", categoryError.message);

  const filters = parsed.valid
    ? parsed.value
    : { page: 1, limit: 12, sort: "newest" as const };
  const result = parsed.valid
    ? await getPublicProducts(filters)
    : { products: [], count: 0, page: 1, error: false };

  const totalPages = Math.ceil(result.count / filters.limit);
  const formatPrice = (price: number, currency: string) =>
    new Intl.NumberFormat("en-NG", {
      style: "currency",
      currency,
      maximumFractionDigits: 2,
    }).format(price);

  return (
    <main className="min-h-screen bg-[#0b1120] text-[#F5F1E8]">
      <StorefrontHeader />

      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#E5C76B]">Browse</p>
          <h1 className="mt-2 text-3xl font-bold sm:text-4xl">Explore products</h1>
          <p className="mt-3 max-w-xl text-sm leading-6 text-[#A8A29A]">
            Discover available products from approved Verivo stores.
          </p>
        </div>

        <form action="/products" method="get" className="mt-8 grid gap-3 rounded-2xl border border-[#292621] bg-[#111827] p-4 sm:grid-cols-2 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)_auto]">
          <label className="text-xs font-medium text-[#A8A29A]">
            Search products
            <input
              type="search"
              name="q"
              maxLength={100}
              defaultValue={filters.query ?? ""}
              placeholder="Search by product name"
              className="mt-2 w-full rounded-xl border border-[#292621] bg-[#0b1120] px-4 py-3 text-sm text-[#F5F1E8] outline-none focus:border-[#D4AF37]"
            />
          </label>
          <label className="text-xs font-medium text-[#A8A29A]">
            Category
            <select name="category" defaultValue={filters.category ?? ""} className="mt-2 w-full rounded-xl border border-[#292621] bg-[#0b1120] px-3 py-3 text-sm text-[#F5F1E8] outline-none focus:border-[#D4AF37]">
              <option value="">All categories</option>
              {(categories ?? []).map((category) => (
                <option key={category.id} value={category.slug}>{category.name}</option>
              ))}
            </select>
          </label>
          <label className="text-xs font-medium text-[#A8A29A]">
            Sort by
            <select name="sort" defaultValue={filters.sort} className="mt-2 w-full rounded-xl border border-[#292621] bg-[#0b1120] px-3 py-3 text-sm text-[#F5F1E8] outline-none focus:border-[#D4AF37]">
              <option value="newest">Newest first</option>
              <option value="price_asc">Price: low to high</option>
              <option value="price_desc">Price: high to low</option>
              <option value="name_asc">Name: A to Z</option>
            </select>
          </label>
          <div className="flex items-end gap-2">
            <button type="submit" className="min-h-11 flex-1 rounded-xl bg-[#D4AF37] px-5 py-3 text-sm font-semibold text-[#0b1120] transition hover:bg-[#E5C76B]">Apply</button>
            <Link href="/products" className="inline-flex min-h-11 items-center justify-center rounded-xl border border-[#292621] px-4 py-3 text-sm text-[#C8C2B8] hover:border-[#D4AF37]">Clear</Link>
          </div>
        </form>

        {!parsed.valid ? (
          <div role="alert" className="mt-8 rounded-2xl border border-amber-400/30 bg-amber-400/[0.06] p-5 text-sm text-amber-200">
            {parsed.error} Please adjust your filters and try again.
          </div>
        ) : result.error ? (
          <div role="alert" className="mt-8 rounded-2xl border border-red-400/30 bg-red-400/[0.06] p-6 text-sm text-red-200">
            Products could not be loaded. Please refresh the page and try again.
          </div>
        ) : (
          <>
            <div className="mt-7 flex flex-wrap items-center justify-between gap-3 text-sm text-[#A8A29A]" aria-live="polite">
              <p>{result.count} {result.count === 1 ? "product" : "products"} found</p>
              {totalPages > 0 && <p>Page {result.page} of {totalPages}</p>}
            </div>

            {result.products.length === 0 ? (
              <div className="mt-6 rounded-3xl border border-[#292621] bg-[#111827] px-6 py-16 text-center">
                <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-[#D4AF37]/10 text-2xl text-[#E5C76B]">V</div>
                <h2 className="mt-5 text-xl font-semibold">No matching products</h2>
                <p className="mx-auto mt-3 max-w-md text-sm leading-6 text-[#A8A29A]">
                  {filters.query || filters.category
                    ? "Try a different search term or category, or clear your filters."
                    : "New products from approved stores will appear here when available."}
                </p>
                <Link href="/products" className="mt-6 inline-flex rounded-full bg-[#D4AF37] px-5 py-3 text-sm font-semibold text-[#0b1120] hover:bg-[#B8962E]">Clear filters</Link>
              </div>
            ) : (
              <div className="mt-6 grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
                {result.products.map((product) => (
                  <article key={product.id} className="group overflow-hidden rounded-3xl border border-[#292621] bg-[#111827] transition duration-300 hover:-translate-y-1 hover:border-[#E5C76B]/50">
                    <Link href={`/products/${product.slug}`} aria-label={`View ${product.name}`} className="relative flex h-56 items-center justify-center overflow-hidden bg-gradient-to-br from-[#D4AF37]/15 via-[#111827] to-[#0b1120]">
                      {product.image_url ? (
                        <Image src={product.image_url} alt={product.name} fill sizes="(max-width: 640px) 100vw, (max-width: 1280px) 50vw, 33vw" unoptimized className="object-cover transition duration-300 group-hover:scale-105" />
                      ) : (
                        <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-[#E5C76B]/20 bg-[#D4AF37]/10 text-2xl font-bold text-[#E5C76B]">V</div>
                      )}
                    </Link>
                    <div className="p-5">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <span className="rounded-full bg-emerald-500/10 px-2 py-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-emerald-400">In stock</span>
                        <Link href={`/stores/${product.vendor.slug}`} className="text-xs text-[#A8A29A] transition hover:text-[#E5C76B]">{product.vendor.name}</Link>
                      </div>
                      {product.category && <p className="mt-3 text-xs text-[#E5C76B]">{product.category.name}</p>}
                      <h2 className="mt-3 text-xl font-semibold text-[#F5F1E8] transition group-hover:text-[#E5C76B]">{product.name}</h2>
                      <p className="mt-2 min-h-12 text-sm leading-6 text-[#A8A29A]">{product.description || "No description available yet."}</p>
                      <div className="mt-5 flex items-center justify-between gap-3 border-t border-[#292621] pt-4">
                        <span className="text-lg font-bold text-[#E5C76B]">{formatPrice(product.price, product.currency)}</span>
                        <Link href={`/products/${product.slug}`} className="rounded-full border border-[#E5C76B]/30 px-4 py-2 text-xs font-semibold text-[#E5C76B] transition hover:bg-[#D4AF37]/10">View item</Link>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}

            {totalPages > 1 && (
              <nav aria-label="Product result pages" className="mt-10 flex flex-wrap items-center justify-center gap-2">
                {result.page > 1 && <Link rel="prev" href={buildPageHref(result.page - 1, filters)} className="rounded-xl border border-[#292621] px-4 py-2 text-sm text-[#F5F1E8] hover:border-[#D4AF37]">Previous</Link>}
                <span className="px-3 py-2 text-sm text-[#A8A29A]">Page {result.page} of {totalPages}</span>
                {result.page < totalPages && <Link rel="next" href={buildPageHref(result.page + 1, filters)} className="rounded-xl border border-[#292621] px-4 py-2 text-sm text-[#F5F1E8] hover:border-[#D4AF37]">Next</Link>}
              </nav>
            )}
          </>
        )}
      </section>

      <footer className="border-t border-[#292621]">
        <div className="mx-auto max-w-7xl px-4 py-6 text-sm text-[#A8A29A] sm:px-6 lg:px-8">© 2026 Verivo. Built for trusted commerce.</div>
      </footer>
    </main>
  );
}
