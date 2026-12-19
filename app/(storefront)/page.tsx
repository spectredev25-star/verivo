import Link from "next/link";
import Image from "next/image";
import { cookies } from "next/headers";
import { createClient } from "@/libs/supabase/server";
import { getPublicProducts } from "@/libs/api/public-products";
import StorefrontHeader from "@/components/storefront/storefront-header";
import HeroHeadline from "@/components/storefront/hero-headline";

const categoryIcons: Record<string, string> = {
  accessories: "👜",
  beauty: "✨",
  electronics: "🔌",
  fashion: "👗",
  "home-living": "🏠",
};

function formatPrice(price: number, currency: string) {
  return new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency,
    maximumFractionDigits: 2,
  }).format(price);
}

export default async function StorefrontPage() {
  const cookieStore = await cookies();
  const supabase = createClient(cookieStore);
  const results = await Promise.all([
    supabase.from("categories").select("id, name, slug").eq("is_active", true).order("name", { ascending: true }),
    getPublicProducts({ limit: 8 }),
  ]);
  const categories = results[0].data;
  const categoryError = results[0].error;
  const catalogue = results[1];
  if (categoryError) console.error("Unable to load storefront categories:", categoryError);
  const products = catalogue.products;

  return (
    <main className="min-h-screen bg-[#0b1120] text-[#F5F1E8]">
      <StorefrontHeader />

      <section className="relative isolate overflow-hidden bg-[#0b1120]">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
          <div className="absolute -right-40 -top-40 h-[28rem] w-[28rem] rounded-full bg-[#D4AF37]/[0.07] blur-3xl" />
          <div className="absolute -bottom-48 left-[-8rem] h-[24rem] w-[24rem] rounded-full bg-[#E5C76B]/[0.04] blur-3xl" />
        </div>
        <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-10 px-4 py-14 sm:px-6 sm:py-16 md:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] md:gap-8 lg:gap-14 lg:px-8 lg:py-20">
          <div className="relative z-10 min-w-0 max-w-2xl">
            <span className="inline-flex items-center gap-2 rounded-full border border-[#E5C76B]/30 bg-[#D4AF37]/[0.08] px-3.5 py-1.5 text-[11px] font-semibold uppercase tracking-[0.2em] text-[#E5C76B]">
              <span aria-hidden="true" className="size-1.5 rounded-full bg-[#E5C76B]" />
              A marketplace built on trust
            </span>
            <HeroHeadline />
            <p className="mt-6 max-w-xl text-base leading-8 text-[#A8A29A] sm:text-lg">
              Verivo is a trust-focused marketplace connecting customers with identity-verified vendors. We promote clear product information, fair policies, and accountability throughout the buying experience.
            </p>
            <div className="mt-9 flex flex-col gap-3 sm:flex-row sm:items-center">
              <Link href="/products" className="inline-flex min-h-12 items-center justify-center rounded-full bg-[#D4AF37] px-7 py-3 text-sm font-semibold text-[#0b1120] shadow-lg shadow-[#D4AF37]/10 transition duration-200 hover:-translate-y-0.5 hover:bg-[#E5C76B] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E5C76B] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0b1120]">
                Explore the marketplace
                <span aria-hidden="true" className="ml-2">→</span>
              </Link>
              <Link href="/vendor/onboarding" className="inline-flex min-h-12 items-center justify-center rounded-full border border-[#F5F1E8]/20 px-7 py-3 text-sm font-semibold text-[#F5F1E8] transition duration-200 hover:border-[#E5C76B]/60 hover:bg-white/[0.03] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E5C76B] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0b1120]">
                Sell on Verivo
              </Link>
            </div>
            <div className="mt-9 flex flex-wrap gap-x-6 gap-y-2 border-t border-[#292621] pt-5 text-xs font-medium tracking-wide text-[#A8A29A]">
              <span>Identity verification</span>
              <span className="text-[#D4AF37]">·</span>
              <span>Clear product information</span>
              <span className="text-[#D4AF37]">·</span>
              <span>Marketplace accountability</span>
            </div>
          </div>

          <div className="relative mx-auto w-full min-w-0 max-w-none md:ml-auto">
            <div aria-hidden="true" className="absolute -inset-3 rounded-[2rem] border border-[#D4AF37]/15" />
            <div className="relative aspect-[3/2] w-full overflow-hidden rounded-[1.75rem] border border-[#E5C76B]/20 bg-[#111827] shadow-2xl shadow-black/30">
              <Image
                src="/images/file_000000003ee881f48d0154cf1cad4de7.png"
                alt="Verivo marketplace hero image representing trusted commerce"
                fill
                priority
                sizes="(max-width: 1024px) 100vw, 46vw"
                className="object-cover"
              />
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#0b1120]/90 via-[#0b1120]/25 to-transparent px-5 pb-5 pt-16 sm:px-7 sm:pb-7">
                <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#E5C76B]">Built around trust</p>
                <p className="mt-2 max-w-xs text-lg font-semibold leading-snug text-[#F5F1E8] sm:text-xl">Confidence begins with knowing who you are buying from.</p>
              </div>
            </div>
            <div className="absolute -bottom-5 -left-2 hidden rounded-2xl border border-[#E5C76B]/20 bg-[#111827]/95 px-4 py-3 shadow-xl backdrop-blur sm:block lg:-left-8">
              <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#A8A29A]">The Verivo promise</p>
              <p className="mt-1 text-sm font-semibold text-[#F5F1E8]">Transparency. Trust. Accountability.</p>
            </div>
          </div>
        </div>
      </section>

      <section className="border-y border-[#292621] bg-[#111827]">
        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between">
            <h2 className="text-2xl font-bold text-[#F5F1E8]">Shop by category</h2>
            <Link href="/products" className="text-sm font-semibold text-[#E5C76B] hover:text-[#D4AF37]">View all →</Link>
          </div>
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
            {(categories ?? []).map((category) => (
              <Link key={category.id} href="/products" className="rounded-2xl border border-[#292621] bg-[#0b1120] p-5 transition hover:-translate-y-1 hover:border-[#E5C76B]">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#D4AF37]/10 text-2xl">{categoryIcons[category.slug] ?? "🛍️"}</div>
                <p className="mt-4 text-sm font-semibold text-[#F5F1E8]">{category.name}</p>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#E5C76B]">Fresh from the marketplace</p>
            <h2 className="mt-2 text-2xl font-bold text-[#F5F1E8]">Latest products</h2>
          </div>
          <Link href="/products" className="text-sm font-semibold text-[#E5C76B] hover:text-[#D4AF37]">Explore more →</Link>
        </div>
        {catalogue.error ? (
          <div className="mt-6 rounded-3xl border border-red-400/20 bg-red-400/[0.06] p-8 text-sm text-red-200">
            Product listings are temporarily unavailable. Please revisit the shop shortly.
          </div>
        ) : products.length === 0 ? (
          <div className="mt-6 rounded-3xl border border-[#292621] bg-[#111827] px-6 py-14 text-center">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-[#D4AF37]/10 text-2xl font-bold text-[#E5C76B]">V</div>
            <h3 className="mt-5 text-xl font-semibold">No products available yet</h3>
            <p className="mx-auto mt-3 max-w-md text-sm leading-6 text-[#A8A29A]">When approved stores publish active products, they will appear here.</p>
            <Link href="/products" className="mt-6 inline-flex rounded-full bg-[#D4AF37] px-5 py-3 text-sm font-semibold text-[#0b1120]">Browse catalogue</Link>
          </div>
        ) : (
          <div className="mt-6 grid gap-6 sm:grid-cols-2 xl:grid-cols-4">
            {products.slice(0, 4).map((product) => (
              <article key={product.id} className="overflow-hidden rounded-3xl border border-[#292621] bg-[#111827]">
                <Link href={`/products/${product.slug}`} className="relative flex h-48 items-center justify-center overflow-hidden bg-gradient-to-br from-[#D4AF37]/15 via-[#111827] to-[#0b1120]">
                  {product.image_url ? (
                    <Image src={product.image_url} alt={product.name} fill sizes="(max-width: 640px) 100vw, (max-width: 1280px) 50vw, 25vw" unoptimized className="object-cover" />
                  ) : (
                    <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-[#E5C76B]/20 bg-[#D4AF37]/10 text-2xl font-bold text-[#E5C76B]">V</div>
                  )}
                </Link>
                <div className="p-5">
                  <div className="flex items-center justify-between gap-3">
                    <span className={`rounded-full px-2 py-1 text-[10px] font-semibold uppercase tracking-[0.12em] ${product.stock_quantity > 0 ? "bg-emerald-500/10 text-emerald-400" : "bg-red-500/10 text-red-300"}`}>
                      {product.stock_quantity > 0 ? "In stock" : "Out of stock"}
                    </span>
                    <Link href={`/stores/${product.vendor.slug}`} className="truncate text-xs text-[#A8A29A] hover:text-[#E5C76B]">{product.vendor.name}</Link>
                  </div>
                  <h3 className="mt-4 line-clamp-2 text-lg font-semibold text-[#F5F1E8]">{product.name}</h3>
                  <div className="mt-4 text-xl font-bold text-[#E5C76B]">{formatPrice(product.price, product.currency)}</div>
                  <Link href={`/products/${product.slug}`} className="mt-4 inline-flex rounded-full border border-[#E5C76B]/30 px-4 py-2 text-xs font-semibold text-[#E5C76B] transition hover:bg-[#D4AF37]/10">View product</Link>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      <section className="bg-[#0b1120]">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <div className="rounded-[28px] border border-[#292621] bg-gradient-to-r from-[#D4AF37]/10 via-[#111827] to-[#111827] p-8">
            <div className="grid gap-6 md:grid-cols-3">
              <div>
                <p className="text-xs uppercase tracking-[0.2em] text-[#A8A29A]">Why Verivo</p>
                <h3 className="mt-3 text-2xl font-bold text-[#F5F1E8]">A clearer way to shop locally</h3>
              </div>
              <div className="rounded-2xl border border-[#292621] bg-[#0b1120] p-5">
                <div className="text-2xl">✅</div>
                <h4 className="mt-3 font-semibold text-[#F5F1E8]">Reviewed stores</h4>
                <p className="mt-2 text-sm text-[#A8A29A]">Stores must pass Verivo’s vendor review before becoming active.</p>
              </div>
              <div className="rounded-2xl border border-[#292621] bg-[#0b1120] p-5">
                <div className="text-2xl">🚚</div>
                <h4 className="mt-3 font-semibold text-[#F5F1E8]">Clear fulfillment</h4>
                <p className="mt-2 text-sm text-[#A8A29A]">Product availability is shown from the current listing record.</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <footer className="border-t border-[#292621] bg-[#0b1120]">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 py-8 text-sm text-[#A8A29A] sm:px-6 lg:flex-row lg:items-center lg:justify-between lg:px-8">
          <p>© 2026 Verivo. Built for trusted commerce.</p>
          <div className="flex gap-5">
            <Link href="/login" className="hover:text-[#F5F1E8]">Login</Link>
            <Link href="/register" className="hover:text-[#F5F1E8]">Register</Link>
            <Link href="/products" className="hover:text-[#F5F1E8]">Products</Link>
          </div>
        </div>
      </footer>
    </main>
  );
}
