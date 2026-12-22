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

      <section className="relative isolate min-h-[650px] overflow-hidden bg-[#0b1120] sm:min-h-[700px] lg:min-h-[740px]">
        <div aria-hidden="true" className="absolute inset-0 -z-20">
          <Image
            src="/images/verivo-hero-background.png"
            alt=""
            fill
            priority
            sizes="100vw"
            className="object-cover object-center"
          />
        </div>
        <div aria-hidden="true" className="absolute inset-0 -z-10 bg-[linear-gradient(90deg,rgba(11,17,32,0.98)_0%,rgba(11,17,32,0.91)_34%,rgba(11,17,32,0.62)_62%,rgba(11,17,32,0.28)_100%)]" />
        <div aria-hidden="true" className="absolute inset-0 -z-10 bg-gradient-to-t from-[#0b1120] via-transparent to-[#0b1120]/35" />
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_18%_50%,rgba(212,175,55,0.12),transparent_48%)]" />

        <div className="mx-auto flex min-h-[650px] max-w-7xl items-center px-4 py-20 sm:min-h-[700px] sm:px-6 lg:min-h-[740px] lg:px-8">
          <div className="relative z-10 max-w-3xl">
            <span className="inline-flex items-center gap-2 rounded-full border border-[#E5C76B]/35 bg-[#0b1120]/55 px-3.5 py-1.5 text-[11px] font-semibold uppercase tracking-[0.2em] text-[#E5C76B] backdrop-blur-sm">
              <span aria-hidden="true" className="size-1.5 rounded-full bg-[#E5C76B]" />
              A marketplace built on trust
            </span>

            <HeroHeadline />

            <p className="mt-7 max-w-2xl text-base leading-8 text-[#D0CBC2] sm:text-lg">
              Online shopping shouldn’t be a leap of faith. Verivo brings customers and identity-verified vendors together through clearer product information, transparent practices and accountability at every step.
            </p>

            <div className="mt-9 flex flex-col gap-3 sm:flex-row sm:items-center">
              <Link
                href="/products"
                className="inline-flex min-h-12 items-center justify-center rounded-full bg-[#D4AF37] px-7 py-3 text-sm font-semibold text-[#0b1120] shadow-lg shadow-[#D4AF37]/15 transition duration-200 hover:-translate-y-0.5 hover:bg-[#E5C76B] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E5C76B] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0b1120]"
              >
                Explore the marketplace
                <span aria-hidden="true" className="ml-2">→</span>
              </Link>
              <Link
                href="/vendor/onboarding"
                className="inline-flex min-h-12 items-center justify-center rounded-full border border-[#E5C76B]/55 bg-[#0b1120]/35 px-7 py-3 text-sm font-semibold text-[#F5F1E8] backdrop-blur-sm transition duration-200 hover:-translate-y-0.5 hover:border-[#E5C76B] hover:bg-[#D4AF37]/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E5C76B] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0b1120]"
              >
                Become a vendor
              </Link>
            </div>

            <div className="mt-10 flex flex-wrap gap-x-5 gap-y-2 border-t border-white/15 pt-5 text-xs font-medium tracking-wide text-[#D0CBC2] sm:gap-x-6">
              <span>Identity verification</span>
              <span className="text-[#D4AF37]">·</span>
              <span>Transparent listings</span>
              <span className="text-[#D4AF37]">·</span>
              <span>Marketplace accountability</span>
            </div>
          </div>
        </div>
      </section>

      <section aria-labelledby="trust-problem-heading" className="border-y border-[#292621] bg-[#0e1626]">
        <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 sm:py-24 lg:px-8">
          <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center">
            <div className="max-w-3xl">
              <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#E5C76B]">The problem</p>
              <h2 id="trust-problem-heading" className="mt-4 text-3xl font-semibold leading-tight tracking-tight text-[#F5F1E8] sm:text-4xl lg:text-5xl">
                Online shopping has a <span className="text-[#E5C76B]">trust problem.</span>
              </h2>
              <p className="mt-6 max-w-2xl text-base leading-8 text-[#C4C0B8] sm:text-lg">
                Buying something online shouldn’t mean taking a chance on who you’re buying from, what you’ll receive, or whether anyone will take responsibility when things go wrong.
              </p>
            </div>

            <div aria-hidden="true" className="mx-auto flex size-28 shrink-0 items-center justify-center rounded-3xl border border-[#E5C76B]/20 bg-[#182338] sm:size-36 lg:mx-0">
              <svg viewBox="0 0 100 100" className="size-20 sm:size-24" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M50 8L81 20V45C81 65 68.5 81 50 91C31.5 81 19 65 19 45V20L50 8Z" stroke="#D4AF37" strokeWidth="2.4" strokeLinejoin="round" />
                <path d="M50 9V29L42 38L52 47L43 58L50 68" stroke="#E5C76B" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
                <path d="M57 32L66 41M34 57L43 65" stroke="#E5C76B" strokeWidth="2" strokeLinecap="round" />
              </svg>
            </div>
          </div>

          <ul className="mt-14 divide-y divide-white/10 border-y border-white/10">
            <li className="grid gap-3 py-7 sm:grid-cols-[3.5rem_minmax(0,1fr)] sm:gap-5">
              <span aria-hidden="true" className="text-sm font-semibold tracking-wider text-[#D4AF37]">01</span>
              <div>
                <h3 className="text-lg font-semibold text-[#F5F1E8] sm:text-xl">Product misrepresentation</h3>
                <p className="mt-2 max-w-3xl text-sm leading-7 text-[#A8A29A] sm:text-base">What arrives doesn’t always match what was advertised. Images and descriptions can set expectations that the actual product fails to meet.</p>
              </div>
            </li>
            <li className="grid gap-3 py-7 sm:grid-cols-[3.5rem_minmax(0,1fr)] sm:gap-5">
              <span aria-hidden="true" className="text-sm font-semibold tracking-wider text-[#D4AF37]">02</span>
              <div>
                <h3 className="text-lg font-semibold text-[#F5F1E8] sm:text-xl">Unverified seller identities</h3>
                <p className="mt-2 max-w-3xl text-sm leading-7 text-[#A8A29A] sm:text-base">A convincing profile or conversation doesn’t necessarily tell you who is really behind the seller account.</p>
              </div>
            </li>
            <li className="grid gap-3 py-7 sm:grid-cols-[3.5rem_minmax(0,1fr)] sm:gap-5">
              <span aria-hidden="true" className="text-sm font-semibold tracking-wider text-[#D4AF37]">03</span>
              <div>
                <h3 className="text-lg font-semibold text-[#F5F1E8] sm:text-xl">Lack of accountability</h3>
                <p className="mt-2 max-w-3xl text-sm leading-7 text-[#A8A29A] sm:text-base">When a transaction goes wrong, reaching the seller, getting clear answers or resolving the issue can be difficult.</p>
              </div>
            </li>
          </ul>

          <p className="mt-10 text-center text-base font-medium tracking-wide text-[#E5C76B] sm:text-lg">
            Buying online shouldn’t require blind faith.
          </p>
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
