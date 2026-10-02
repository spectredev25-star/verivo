import Link from "next/link";

const categories = [
  { name: "Fresh groceries", icon: "🥬" },
  { name: "Home essentials", icon: "🏠" },
  { name: "Health & beauty", icon: "✨" },
  { name: "Electronics", icon: "🔌" },
  { name: "Fashion", icon: "👗" },
  { name: "Wellness", icon: "🌿" },
];

const featuredProducts = [
  {
    name: "Heritage Rice Pack",
    price: "₦ 8,400",
    vendor: "Milo Foods",
    badge: "Best seller",
    accent: "from-[#D4AF37]/25 to-[#F5F1E8]/5",
  },
  {
    name: "Smart Speaker Mini",
    price: "₦ 23,500",
    vendor: "Nova Tech",
    badge: "New arrival",
    accent: "from-[#E5C76B]/20 to-[#0f172a]/5",
  },
  {
    name: "Essential Care Kit",
    price: "₦ 15,900",
    vendor: "Luna Wellness",
    badge: "Verified",
    accent: "from-[#4D8B62]/20 to-[#0f172a]/5",
  },
  {
    name: "Premium Linen Set",
    price: "₦ 18,200",
    vendor: "Velora Home",
    badge: "Top rated",
    accent: "from-[#E5C76B]/20 to-[#111827]/5",
  },
];

const trustStats = [
  { label: "Verified vendors", value: "1.2k+" },
  { label: "Orders delivered", value: "94%" },
  { label: "Customer satisfaction", value: "4.9/5" },
];

export default function StorefrontPage() {
  return (
    <main className="min-h-screen bg-[#0b1120] text-[#F5F1E8]">
      <header className="border-b border-[#292621] bg-[#0b1120]/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 sm:px-6 lg:px-8">
          <Link href="/" className="text-2xl font-bold tracking-tight text-[#E5C76B]">
            Verivo
          </Link>

          <nav className="hidden items-center gap-8 text-sm text-[#A8A29A] md:flex">
            <Link href="/" className="transition hover:text-[#F5F1E8]">Home</Link>
            <Link href="/products" className="transition hover:text-[#F5F1E8]">Shop</Link>
            <Link href="/" className="transition hover:text-[#F5F1E8]">Deals</Link>
            <Link href="/" className="transition hover:text-[#F5F1E8]">Support</Link>
          </nav>

          <div className="flex items-center gap-3">
            <Link
              href="/login"
              className="rounded-full border border-[#292621] px-4 py-2 text-sm font-medium text-[#F5F1E8] transition hover:border-[#E5C76B]"
            >
              Sign in
            </Link>
            <Link
              href="/register"
              className="rounded-full bg-[#D4AF37] px-4 py-2 text-sm font-semibold text-[#0b1120] transition hover:bg-[#B8962E]"
            >
              Create account
            </Link>
          </div>
        </div>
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
              <Link
                href="/register"
                className="rounded-full bg-[#D4AF37] px-6 py-3 text-sm font-semibold text-[#0b1120] transition hover:bg-[#B8962E]"
              >
                Start shopping
              </Link>
              <Link
                href="/products"
                className="rounded-full border border-[#E2E8F0] px-6 py-3 text-sm font-semibold text-[#F5F1E8] transition hover:border-[#E5C76B]"
              >
                Browse products
              </Link>
            </div>

            <div className="mt-10 grid max-w-lg grid-cols-3 gap-4">
              {trustStats.map((stat) => (
                <div key={stat.label} className="rounded-2xl border border-[#292621] bg-[#111827] p-4">
                  <div className="text-xl font-bold text-[#E5C76B]">{stat.value}</div>
                  <div className="mt-1 text-xs text-[#A8A29A]">{stat.label}</div>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-[28px] border border-[#292621] bg-gradient-to-br from-[#D4AF37]/15 via-[#111827] to-[#0f172a] p-5 shadow-2xl shadow-[#D4AF37]/10">
            <div className="rounded-[22px] border border-[#292621] bg-[#0b1120] p-5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs uppercase tracking-[0.2em] text-[#A8A29A]">Marketplace</p>
                  <h2 className="mt-2 text-2xl font-bold text-[#F5F1E8]">Today’s picks</h2>
                </div>
                <span className="rounded-full border border-[#E5C76B]/30 bg-[#D4AF37]/10 px-2.5 py-1 text-xs font-medium text-[#E5C76B]">
                  Live
                </span>
              </div>

              <div className="mt-6 space-y-4">
                {featuredProducts.slice(0, 3).map((product) => (
                  <div key={product.name} className="rounded-2xl border border-[#292621] bg-[#111827] p-4">
                    <div className="flex items-center justify-between gap-4">
                      <div>
                        <p className="text-xs uppercase tracking-[0.14em] text-[#A8A29A]">{product.vendor}</p>
                        <h3 className="mt-1 text-base font-semibold text-[#F5F1E8]">{product.name}</h3>
                      </div>
                      <span className="rounded-full bg-[#D4AF37]/15 px-2 py-1 text-[10px] font-semibold uppercase tracking-[0.1em] text-[#E5C76B]">
                        {product.badge}
                      </span>
                    </div>
                    <div className="mt-4 flex items-center justify-between">
                      <span className="text-lg font-bold text-[#E5C76B]">{product.price}</span>
                      <button className="rounded-full bg-[#D4AF37] px-3 py-2 text-xs font-semibold text-[#0b1120]">
                        Add to cart
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="border-y border-[#292621] bg-[#111827]">
        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between">
            <h2 className="text-2xl font-bold text-[#F5F1E8]">Shop by category</h2>
            <Link href="/products" className="text-sm font-semibold text-[#E5C76B] hover:text-[#D4AF37]">
              View all →
            </Link>
          </div>

          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
            {categories.map((category) => (
              <Link
                key={category.name}
                href="/products"
                className="rounded-2xl border border-[#292621] bg-[#0b1120] p-5 transition hover:-translate-y-1 hover:border-[#E5C76B]"
              >
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#D4AF37]/10 text-2xl">
                  {category.icon}
                </div>
                <p className="mt-4 text-sm font-semibold text-[#F5F1E8]">{category.name}</p>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between">
          <h2 className="text-2xl font-bold text-[#F5F1E8]">Featured products</h2>
          <Link href="/products" className="text-sm font-semibold text-[#E5C76B] hover:text-[#D4AF37]">
            Explore more →
          </Link>
        </div>

        <div className="mt-6 grid gap-6 md:grid-cols-2 xl:grid-cols-4">
          {featuredProducts.map((product) => (
            <article key={product.name} className="overflow-hidden rounded-3xl border border-[#292621] bg-[#111827]">
              <div className={`h-44 bg-gradient-to-br ${product.accent}`} />
              <div className="p-5">
                <div className="flex items-center justify-between gap-3">
                  <span className="rounded-full bg-[#D4AF37]/15 px-2 py-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#E5C76B]">
                    {product.badge}
                  </span>
                  <span className="text-xs text-[#A8A29A]">{product.vendor}</span>
                </div>

                <h3 className="mt-4 text-lg font-semibold text-[#F5F1E8]">{product.name}</h3>
                <div className="mt-4 flex items-center justify-between">
                  <span className="text-xl font-bold text-[#E5C76B]">{product.price}</span>
                  <button className="rounded-full border border-[#E5C76B]/30 px-3 py-2 text-xs font-semibold text-[#E5C76B] transition hover:bg-[#D4AF37]/10">
                    View item
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className="bg-[#0b1120]">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <div className="rounded-[28px] border border-[#292621] bg-gradient-to-r from-[#D4AF37]/10 via-[#111827] to-[#111827] p-8">
            <div className="grid gap-6 md:grid-cols-3">
              <div>
                <p className="text-xs uppercase tracking-[0.2em] text-[#A8A29A]">Why Verivo</p>
                <h3 className="mt-3 text-2xl font-bold text-[#F5F1E8]">Reason to shop here</h3>
              </div>

              <div className="rounded-2xl border border-[#292621] bg-[#0b1120] p-5">
                <div className="text-2xl">✅</div>
                <h4 className="mt-3 font-semibold text-[#F5F1E8]">Verified sellers</h4>
                <p className="mt-2 text-sm text-[#A8A29A]">Every vendor is reviewed before listing and selling.</p>
              </div>

              <div className="rounded-2xl border border-[#292621] bg-[#0b1120] p-5">
                <div className="text-2xl">🚚</div>
                <h4 className="mt-3 font-semibold text-[#F5F1E8]">Faster fulfillment</h4>
                <p className="mt-2 text-sm text-[#A8A29A]">Track orders, pickup windows, and delivery progress in one place.</p>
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
