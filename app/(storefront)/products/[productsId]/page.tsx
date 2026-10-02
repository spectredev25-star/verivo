import Link from "next/link";
import { notFound } from "next/navigation";

const catalog = {
  "heritage-rice-pack": {
    name: "Heritage Rice Pack",
    vendor: "Milo Foods",
    price: "₦ 8,400",
    description: "Long-grain rice curated for quality, taste, and family meals.",
    details: [
      "5kg premium family pack",
      "Naturally processed and sourced responsibly",
      "Ships in 24 to 48 hours",
    ],
  },
  "smart-speaker-mini": {
    name: "Smart Speaker Mini",
    vendor: "Nova Tech",
    price: "₦ 23,500",
    description: "A compact smart speaker with voice support and premium audio performance.",
    details: [
      "Voice assistant integration",
      "360° sound with deep bass",
      "Wireless pairing support",
    ],
  },
  "essential-care-kit": {
    name: "Essential Care Kit",
    vendor: "Luna Wellness",
    price: "₦ 15,900",
    description: "A practical wellness kit for personal care and daily routines.",
    details: [
      "Daily hygiene essentials",
      "Selected for everyday self-care",
      "Ideal for gifting and replenishment",
    ],
  },
  "premium-linen-set": {
    name: "Premium Linen Set",
    vendor: "Velora Home",
    price: "₦ 18,200",
    description: "Soft, breathable linen for restful living and elevated home comfort.",
    details: [
      "Luxury texture and breathable comfort",
      "Easy-care finish",
      "Fits queen and king bedding sizes",
    ],
  },
  "citrus-glow-serum": {
    name: "Citrus Glow Serum",
    vendor: "Sage & Bloom",
    price: "₦ 11,300",
    description: "Lightweight brightening serum for a healthy, glowing finish.",
    details: [
      "Hydrating and skin-brightening blend",
      "Works well with daily skincare routines",
      "Cruelty-free formulation",
    ],
  },
  "portable-blender": {
    name: "Portable Blender",
    vendor: "Stellar Living",
    price: "₦ 14,700",
    description: "Rechargeable blender designed for healthy living anywhere you go.",
    details: [
      "USB-C rechargeable battery",
      "Portable and travel-friendly",
      "Ideal for smoothies and shakes",
    ],
  },
} as const;

type CatalogKey = keyof typeof catalog;

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ productsId: string }>;
}) {
  const { productsId } = await params;
  const product = catalog[productsId as CatalogKey];

  if (!product) {
    notFound();
  }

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
        </div>
      </header>

      <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-8 lg:grid-cols-[1.1fr_0.9fr]">
          <div className="rounded-[28px] border border-[#292621] bg-[#111827] p-5">
            <div className="h-[420px] rounded-[24px] bg-gradient-to-br from-[#D4AF37]/20 via-[#111827] to-[#0b1120]" />
          </div>

          <div className="rounded-[28px] border border-[#292621] bg-[#111827] p-6">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#E5C76B]">{product.vendor}</p>
            <h1 className="mt-3 text-3xl font-bold text-[#F5F1E8]">{product.name}</h1>
            <div className="mt-5 flex items-center gap-3">
              <span className="text-3xl font-black text-[#E5C76B]">{product.price}</span>
              <span className="rounded-full bg-[#D4AF37]/15 px-2 py-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#E5C76B]">
                In stock
              </span>
            </div>

            <p className="mt-5 text-base leading-7 text-[#A8A29A]">{product.description}</p>

            <div className="mt-6 flex flex-col gap-3 sm:flex-row">
              <button className="rounded-full bg-[#D4AF37] px-5 py-3 text-sm font-semibold text-[#0b1120] hover:bg-[#B8962E]">
                Add to cart
              </button>
              <Link
                href="/products"
                className="rounded-full border border-[#E2E8F0] px-5 py-3 text-sm font-semibold text-[#F5F1E8] hover:border-[#E5C76B]"
              >
                Continue shopping
              </Link>
            </div>

            <div className="mt-8 rounded-2xl border border-[#292621] bg-[#0b1120] p-5">
              <h2 className="text-sm font-semibold uppercase tracking-[0.18em] text-[#A8A29A]">Product details</h2>
              <ul className="mt-4 space-y-3 text-sm text-[#F5F1E8]">
                {product.details.map((detail) => (
                  <li key={detail} className="flex items-start gap-3">
                    <span className="mt-1 text-[#E5C76B]">•</span>
                    <span>{detail}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
