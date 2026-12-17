import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cookies } from "next/headers";
import { createClient } from "@/libs/supabase/server";
import { getPublicProducts } from "@/libs/api/public-products";
import StorefrontHeader from "@/components/storefront/storefront-header";
import { isPubliclyEligibleStore } from "@/libs/api/storefront-eligibility";

export default async function PublicStorefrontPage({
  params,
}: {
  params: Promise<{ storeSlug: string }>;
}) {
  const { storeSlug } = await params;
  const cookieStore = await cookies();
  const supabase = createClient(cookieStore);

  // Only public columns are selected. Store RLS additionally limits this
  // query to active stores; pending and suspended stores resolve as not found.
  const { data: store, error: storeError } = await supabase
    .from("stores")
    .select("id, name, slug, description, logo_url, status")
    .eq("slug", storeSlug)
    .eq("status", "active")
    .maybeSingle();

  if (storeError) {
    console.error("Unable to load public store:", storeError.message);
    throw new Error("Unable to load this store.");
  }
  if (!store || !isPubliclyEligibleStore(store.status)) notFound();

  const catalogue = await getPublicProducts({ storeId: store.id, limit: 24 });
  const formatPrice = (price: number, currency: string) =>
    new Intl.NumberFormat("en-NG", {
      style: "currency", currency, maximumFractionDigits: 2,
    }).format(price);

  return (
    <main className="min-h-screen bg-[#0b1120] text-[#F5F1E8]">
      <StorefrontHeader />
      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <Link href="/products" className="text-sm text-[#A8A29A] hover:text-[#E5C76B]">← Back to products</Link>
        <div className="mt-6 overflow-hidden rounded-3xl border border-[#292621] bg-[#111827]">
          <div className="flex flex-col gap-6 p-6 sm:flex-row sm:items-center sm:p-8">
            <div className="relative flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-[#E5C76B]/20 bg-[#D4AF37]/10 text-3xl font-bold text-[#E5C76B]">
              {store.logo_url ? (
                <Image src={store.logo_url} alt={`${store.name} logo`} fill sizes="96px" unoptimized className="object-cover" />
              ) : (
                store.name.slice(0, 1).toUpperCase()
              )}
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-3">
                <h1 className="text-3xl font-bold sm:text-4xl">{store.name}</h1>
                <span className="rounded-full border border-emerald-400/25 bg-emerald-400/10 px-3 py-1 text-xs font-semibold text-emerald-300">Verivo-approved seller</span>
              </div>
              <p className="mt-3 max-w-3xl whitespace-pre-line text-sm leading-7 text-[#A8A29A]">
                {store.description || "This seller has not added a store description yet."}
              </p>
              <p className="mt-3 text-xs text-[#8F8A82]">Seller status: Active · Approved through Verivo’s vendor review process</p>
            </div>
          </div>
        </div>

        <div className="mt-10 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#E5C76B]">Store catalogue</p>
            <h2 className="mt-2 text-2xl font-bold">Products from {store.name}</h2>
          </div>
          <p className="text-sm text-[#A8A29A]">{catalogue.count} {catalogue.count === 1 ? "product" : "products"} available</p>
        </div>

        {catalogue.error ? (
          <div role="alert" className="mt-6 rounded-2xl border border-red-400/30 bg-red-400/[0.06] p-6 text-sm text-red-200">
            This store’s products could not be loaded. Please try again shortly.
          </div>
        ) : catalogue.products.length === 0 ? (
          <div className="mt-6 rounded-3xl border border-[#292621] bg-[#111827] px-6 py-16 text-center">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-[#D4AF37]/10 text-2xl font-bold text-[#E5C76B]">V</div>
            <h3 className="mt-5 text-xl font-semibold">No products available yet</h3>
            <p className="mx-auto mt-3 max-w-md text-sm leading-6 text-[#A8A29A]">This store is active, but it does not currently have any available products.</p>
            <Link href="/products" className="mt-6 inline-flex rounded-full bg-[#D4AF37] px-5 py-3 text-sm font-semibold text-[#0b1120]">Explore other products</Link>
          </div>
        ) : (
          <div className="mt-6 grid gap-6 sm:grid-cols-2 xl:grid-cols-4">
            {catalogue.products.map((product) => (
              <article key={product.id} className="group overflow-hidden rounded-3xl border border-[#292621] bg-[#111827] transition hover:-translate-y-1 hover:border-[#E5C76B]/50">
                <Link href={`/products/${product.slug}`} aria-label={`View ${product.name}`} className="relative flex h-52 items-center justify-center overflow-hidden bg-gradient-to-br from-[#D4AF37]/15 via-[#111827] to-[#0b1120]">
                  {product.image_url ? (
                    <Image src={product.image_url} alt={product.name} fill sizes="(max-width: 640px) 100vw, (max-width: 1280px) 50vw, 25vw" unoptimized className="object-cover transition duration-300 group-hover:scale-105" />
                  ) : (
                    <span className="flex h-16 w-16 items-center justify-center rounded-2xl border border-[#E5C76B]/20 bg-[#D4AF37]/10 text-2xl font-bold text-[#E5C76B]">V</span>
                  )}
                </Link>
                <div className="p-5">
                  {product.category && <p className="text-xs text-[#E5C76B]">{product.category.name}</p>}
                  <h3 className="mt-2 text-lg font-semibold text-[#F5F1E8]">{product.name}</h3>
                  <p className="mt-2 line-clamp-2 min-h-10 text-sm leading-5 text-[#A8A29A]">{product.description || "No description available yet."}</p>
                  <div className="mt-4 flex items-center justify-between gap-3 border-t border-[#292621] pt-4">
                    <span className="text-lg font-bold text-[#E5C76B]">{formatPrice(product.price, product.currency)}</span>
                    <Link href={`/products/${product.slug}`} className="rounded-full border border-[#E5C76B]/30 px-4 py-2 text-xs font-semibold text-[#E5C76B] hover:bg-[#D4AF37]/10">View product</Link>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
      <footer className="border-t border-[#292621]">
        <div className="mx-auto max-w-7xl px-4 py-6 text-sm text-[#A8A29A] sm:px-6 lg:px-8">© 2026 Verivo. Built for trusted commerce.</div>
      </footer>
    </main>
  );
}
