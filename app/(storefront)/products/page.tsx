import Link from "next/link";

const products = [
  {
    id: "heritage-rice-pack",
    name: "Heritage Rice Pack",
    vendor: "Milo Foods",
    price: "₦ 8,400",
    tag: "Best seller",
    description: "Long-grain rice sourced from trusted growers for family meals and everyday cooking.",
  },
  {
    id: "smart-speaker-mini",
    name: "Smart Speaker Mini",
    vendor: "Nova Tech",
    price: "₦ 23,500",
    tag: "New arrival",
    description: "Compact voice assistant with premium sound, smart home controls, and seamless pairing.",
  },
  {
    id: "essential-care-kit",
    name: "Essential Care Kit",
    vendor: "Luna Wellness",
    price: "₦ 15,900",
    tag: "Verified",
    description: "Everyday health essentials for clean routines, self-care, and home wellness.",
  },
  {
    id: "premium-linen-set",
    name: "Premium Linen Set",
    vendor: "Velora Home",
    price: "₦ 18,200",
    tag: "Top rated",
    description: "Breathable linen bedding designed for comfort, quality, and a refined home feel.",
  },
  {
    id: "citrus-glow-serum",
    name: "Citrus Glow Serum",
    vendor: "Sage & Bloom",
    price: "₦ 11,300",
    tag: "Trending",
    description: "A brightening serum that blends hydration and skin support for daily glow.",
  },
  {
    id: "portable-blender",
    name: "Portable Blender",
    vendor: "Stellar Living",
    price: "₦ 14,700",
    tag: "Popular",
    description: "Rechargeable blender for smoothies, shakes, and healthy routines on the move.",
  },
];

export default function ProductsPage() {
  return (
    <main className="min-h-screen bg-[#0b1120] text-[#F5F1E8]">
      <header className="border-b border-[#292621] bg-[#0b1120]/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 sm:px-6 lg:px-8">
          <Link href="/" className="text-2xl font-bold tracking-tight text-[#E5C76B]">
            Verivo
          </Link>

          <nav className="hidden items-center gap-8 text-sm text-[#A8A29A] md:flex">
            <Link href="/" className="transition hover:text-[#F5F1E8]">Home</Link>
            <Link href="/products" className="font-medium text-[#F5F1E8]">Shop</Link>
            <Link href="/login" className="transition hover:text-[#F5F1E8]">Login</Link>
          </nav>

          <Link
            href="/register"
            className="rounded-full bg-[#D4AF37] px-4 py-2 text-sm font-semibold text-[#0b1120] hover:bg-[#B8962E]"
          >
            Create account
          </Link>
        </div>
      </header>

      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#E5C76B]">Browse</p>
            <h1 className="mt-2 text-3xl font-bold text-[#F5F1E8]">Featured products</h1>
          </div>

          <div className="rounded-full border border-[#292621] bg-[#111827] px-4 py-2 text-sm text-[#A8A29A]">
            6 curated items
          </div>
        </div>

        <div className="mt-8 grid gap-6 md:grid-cols-2 xl:grid-cols-3">
          {products.map((product) => (
            <article key={product.id} className="overflow-hidden rounded-3xl border border-[#292621] bg-[#111827]">
              <div className="h-44 bg-gradient-to-br from-[#D4AF37]/20 via-[#111827] to-[#0b1120]" />

              <div className="p-5">
                <div className="flex items-center justify-between gap-3">
                  <span className="rounded-full bg-[#D4AF37]/15 px-2 py-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#E5C76B]">
                    {product.tag}
                  </span>
                  <span className="text-xs text-[#A8A29A]">{product.vendor}</span>
                </div>

                <h2 className="mt-4 text-xl font-semibold text-[#F5F1E8]">{product.name}</h2>
                <p className="mt-2 text-sm leading-6 text-[#A8A29A]">{product.description}</p>

                <div className="mt-5 flex items-center justify-between">
                  <span className="text-xl font-bold text-[#E5C76B]">{product.price}</span>
                  <Link
                    href={`/products/${product.id}`}
                    className="rounded-full border border-[#E5C76B]/30 px-3 py-2 text-xs font-semibold text-[#E5C76B] transition hover:bg-[#D4AF37]/10"
                  >
                    View item
                  </Link>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>
    </main>
  );
}
