import Link from "next/link";
import Image from "next/image";
import { getPublicProducts } from "@/libs/api/public-products";

const categories = [
  { name: "Fresh groceries", icon: "🥬" },
  { name: "Home essentials", icon: "🏠" },
  { name: "Health & beauty", icon: "✨" },
  { name: "Electronics", icon: "🔌" },
  { name: "Fashion", icon: "👗" },
  { name: "Wellness", icon: "🌿" },
];

function formatPrice(price: number, currency: string) {
  return new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency,
    maximumFractionDigits: 2,
  }).format(price);
}

export default async function StorefrontPage() {
  const catalogue = await getPublicProducts({ limit: 8 });
  const products = catalogue.products;

  return (
    <main className="min-h-screen bg-[#0b1120] text-[#F5F1E8]">
      <header className="border-b border-[#292621] bg-[#0b1120]/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 sm:px-6 lg:px-8">
          <Link href="/" className="text-2xl font-bold tracking-tight text-[#E5C76B]">Verivo</Link>
          <nav className="hidden items-center gap-8 text-sm text-[#A8A29A] md:flex">
            <Link href="/" className="transition hover:text-[#F5F1E8]">Home</Link>
            <Link href="/products" className="transition hover:text-[#F5F1E8]">Shop</Link>
            <Link href="/products" className="transition hover:text-[#F5F1E8]">Discover</Link>
          </nav>
          <div className="flex items-center gap-3">
            <Link href="/login" className="rounded-full border border-[#292621] px-4 py-2 text-sm font-medium text-[#F5F1E8] transition hover:border-[#E5C76B]">Sign in</Link>
            <Link href="/register" className="rounded-full bg-[#D4AF37] px-4 py-2 text-sm font-semibold text-[#0b1120] transition hover:bg-[#B8962E]">Create account</Link>
          </div>
        </div>
        <nav aria-label="Mobile primary navigation" className="border-t border-[#292621] px-4 py-3 md:hidden">
          <div className="mx-auto flex max-w-7xl items-center justify-around gap-4 text-sm font-medium text-[#A8A29A]">
            <Link href="/" aria-current="page" className="rounded-full px-3 py-2 transition hover:bg-[#D4AF37]/10 hover:text-[#E5C76B]">Home</Link>
            <Link href="/products" className="rounded-full px-3 py-2 transition hover:bg-[#D4AF37]/10 hover:text-[#E5C76B]">Shop</Link>
            <Link href="/products" className="rounded-full px-3 py-2 transition hover:bg-[#D4AF37]/10 hover:text-[#E5C76B]">Discover</Link>
          </div>
        </nav>
      </header>

      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid items-center gap-10 lg:grid-cols-[1.2fr_0.8fr]">
          <div>
            <span className="inline-flex rounded-full border border-[#E5C76B]/30 bg-[#D4AF37]/10 px-3 py-1 text-xs font-semibold uppercase tracking-[0.2em] text-[#E5C76B]">
              Trusted buying platform
            </span>
            <h1 className="mt-6 max-w-xl text-4xl font-black tracking-tight text-[#F5F1E8] sm:text-5xl">
              Shop with confidence from verified local vendors.
            </h1>
            <p className="mt-5 max-w-lg text-lg text-[#A8A29A]">
              Discover everyday essentials, premium picks, and trusted sellers in one secure marketplace built for modern buying.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link href="/register" className="rounded-full bg-[#D4AF37] px-6 py-3 text-sm font-semibold text-[#0b1120] transition hover:bg-[#B8962E]">Start shopping</Link>
              <Link href="/products" className="rounded-full border border-[#E2E8F0] px-6 py-3 text-sm font-semibold text-[#F5F1E8] transition hover:border-[#E5C76B]">Browse products</Link>
            </div>
            <p className="mt-8 max-w-lg text-sm leading-6 text-[#A8A29A]">
              Browse active listings from stores approved through Verivo’s vendor review process.
            </p>
          </div>

          <div className="rounded-[28px] border border-[#292621] bg-gradient-to-br from-[#D4AF37]/15 via-[#111827] to-[#0f172a] p-5 shadow-2xl shadow-[#D4AF37]/10">
            <div className="rounded-[22px] border border-[#292621] bg-[#0b1120] p-5">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-xs uppercase tracking-[0.2em] text-[#A8A29A]">Marketplace</p>
                  <h2 className="mt-2 text-2xl font-bold text-[#F5F1E8]">Today’s picks</h2>
                </div>
                <span className="rounded-full border border-[#E5C76B]/30 bg-[#D4AF37]/10 px-2.5 py-1 text-xs font-medium text-[#E5C76B]">Latest listings</span>
              </div>
              {catalogue.error ? (
                <p className="mt-6 rounded-2xl border border-red-400/20 bg-red-400/[0.06] p-4 text-sm text-red-200">
                  We couldn’t load the latest products. Please try again shortly.
                </p>
              ) : products.length === 0 ? (
                <div className="mt-6 rounded-2xl border border-[#292621] bg-[#111827] p-6 text-center">
                  <h3 className="font-semibold">The catalogue is getting ready</h3>
                  <p className="mt-2 text-sm leading-6 text-[#A8A29A]">New products from approved stores will appear here as they become available.</p>
                  <Link href="/products" className="mt-4 inline-flex text-sm font-semibold text-[#E5C76B]">Explore the catalogue →</Link>
                </div>
              ) : (
                <div className="mt-6 space-y-4">
                  {products.slice(0, 3).map((product) => (
                    <Link key={product.id} href={`/products/${product.slug}`} className="block rounded-2xl border border-[#292621] bg-[#111827] p-4 transition hover:border-[#E5C76B]/50">
                      <div className="flex items-center justify-between gap-4">
                        <div className="min-w-0">
                          <p className="truncate text-xs uppercase tracking-[0.14em] text-[#A8A29A]">{product.vendor.name}</p>
                          <h3 className="mt-1 truncate text-base font-semibold text-[#F5F1E8]">{product.name}</h3>
                        </div>
                        <span className="shrink-0 text-sm font-bold text-[#E5C76B]">{formatPrice(product.price, product.currency)}</span>
                      </div>
                      <p className={`mt-2 text-xs ${product.stock_quantity > 0 ? "text-emerald-400" : "text-red-300"}`}>
                        {product.stock_quantity > 0 ? "In stock" : "Out of stock"}
                      </p>
                    </Link>
                  ))}
                </div>
              )}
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
            {categories.map((category) => (
              <Link key={category.name} href="/products" className="rounded-2xl border border-[#292621] bg-[#0b1120] p-5 transition hover:-translate-y-1 hover:border-[#E5C76B]">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#D4AF37]/10 text-2xl">{category.icon}</div>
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
                    <span className="truncate text-xs text-[#A8A29A]">{product.vendor.name}</span>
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
