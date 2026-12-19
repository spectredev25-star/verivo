"use client";

import { useCallback, useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  Clock3,
  Heart,
  Package,
  RefreshCw,
  ShieldCheck,
  ShoppingBag,
  Store,
  Sparkles,
  Truck,
  MapPin as MapPinIcon,
} from "lucide-react";
import { getFeaturedProducts, type Product } from "@/libs/api/products";

const categories = [
  "All",
  "Fashion",
  "Electronics",
  "Home & Living",
  "Beauty",
  "Accessories",
];

const formatPrice = (price: number, currency = "NGN") =>
  new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency,
    maximumFractionDigits: 2,
  }).format(price);

export default function CustomerDashboardPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [activeCategory, setActiveCategory] = useState("All");

  const loadProducts = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const data = await getFeaturedProducts();
      setProducts(data ?? []);
    } catch (err) {
      console.error("Unable to load featured products:", err);
      setError("We couldn't load featured products. Please try again.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadProducts();
    }, 0);

    return () => window.clearTimeout(timer);
  }, [loadProducts]);

  const categoryQuery = activeCategory === "All" ? "" : activeCategory;

  return (
    <div className="min-h-screen space-y-8 bg-[#080B12] text-[#F5F1E8]">
      {/* Welcome hero */}
      <section className="relative isolate overflow-hidden rounded-3xl border border-white/[0.07] bg-[#0B0F18] px-6 py-8 sm:px-10 sm:py-10">
        <div className="pointer-events-none absolute -right-20 -top-28 -z-10 h-72 w-72 rounded-full border border-[#E5C76B]/20" />
        <div className="pointer-events-none absolute -right-6 -top-14 -z-10 h-52 w-52 rounded-full border border-[#E5C76B]/15" />
        <div className="pointer-events-none absolute -bottom-28 right-20 -z-10 h-64 w-64 rounded-full bg-[#D4AF37]/10 blur-3xl" />

        <div className="relative max-w-2xl">
          <span className="inline-flex items-center gap-2 rounded-full border border-[#E5C76B]/25 bg-[#E5C76B]/10 px-3 py-1.5 text-xs font-medium text-[#E5C76B]">
            <Sparkles size={14} />
            YOUR VERIVO MARKETPLACE
          </span>

          <h1 className="mt-5 text-3xl font-semibold tracking-tight text-[#F5F1E8] sm:text-4xl lg:text-5xl">
            Good things are
            <span className="block text-[#E5C76B]">
              worth discovering.
            </span>
          </h1>

          <p className="mt-4 max-w-lg text-sm leading-6 text-gray-400 sm:text-base">
            Explore products from trusted vendors, keep track of your
            purchases, and find something that feels just right.
          </p>

          <div className="mt-7 flex flex-wrap gap-3">
            <Link
              href="/shop"
              className="inline-flex items-center gap-2 rounded-xl bg-[#E5C76B] px-5 py-3 text-sm font-semibold text-[#080B12] transition hover:bg-[#D4AF37]"
            >
              Explore marketplace
              <ArrowUpRight size={17} />
            </Link>

            <Link
              href="/orders"
              className="inline-flex items-center gap-2 rounded-xl border border-white/15 px-5 py-3 text-sm font-medium text-gray-200 transition hover:border-white/25 hover:bg-white/[0.05]"
            >
              Track my orders
              <Package size={17} />
            </Link>
          </div>
        </div>
      </section>

      {/* Vendor application entry point */}
      <section className="relative overflow-hidden rounded-2xl border border-[#D4AF37]/20 bg-gradient-to-br from-[#17170F] via-[#0B0F18] to-[#0B0F18] p-5 sm:p-7">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-4">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-[#D4AF37]/20 bg-[#D4AF37]/10 text-[#E5C76B]">
              <Store size={23} />
            </span>
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#E5C76B]">
                Sell on Verivo
              </p>
              <h2 className="mt-1 text-lg font-semibold text-[#F5F1E8]">
                Ready to bring your business online?
              </h2>
              <p className="mt-2 max-w-xl text-sm leading-6 text-gray-400">
                Apply to become a Verivo vendor. Set up your store and submit
                your business details for review. You can start selling after
                your application is approved.
              </p>
            </div>
          </div>
          <Link
            href="/vendor/onboarding"
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-[#D4AF37] px-5 py-3 text-sm font-semibold text-[#080B12] transition hover:bg-[#E5C76B]"
          >
            Become a vendor
            <ArrowRight size={16} />
          </Link>
        </div>
      </section>

      {/* Shopping shortcuts */}
      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Shortcut
          href="/orders"
          icon={<Truck size={20} />}
          title="Track orders"
          description="Check your deliveries"
        />

        <Shortcut
          href="/wishlist"
          icon={<Heart size={20} />}
          title="My wishlist"
          description="Your saved finds"
        />

        <Shortcut
          href="/shop"
          icon={<ShoppingBag size={20} />}
          title="Explore products"
          description="Find your next favourite"
        />

        <Shortcut
          href="/addresses"
          icon={<MapPinIcon size={20} />}
          title="Delivery details"
          description="Manage your addresses"
        />
      </section>

      {/* Order tracking */}
      <section className="rounded-2xl border border-white/[0.07] bg-[#0B0F18] p-5 sm:p-6">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-4">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-[#D4AF37]/15 bg-[#D4AF37]/10 text-[#E5C76B]">
              <Truck size={23} />
            </span>

            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#E5C76B]">
                Order centre
              </p>

              <h2 className="mt-1 text-lg font-semibold text-[#F5F1E8]">
                Where is your order?
              </h2>

              <p className="mt-1 max-w-xl text-sm leading-6 text-gray-400">
                View order confirmations, payment status, delivery progress,
                and tracking updates in one place.
              </p>
            </div>
          </div>

          <Link
            href="/orders"
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl border border-white/10 px-4 py-3 text-sm font-medium text-gray-200 transition hover:border-[#D4AF37]/50 hover:bg-white/[0.04]"
          >
            Open my orders
            <ArrowRight size={16} />
          </Link>
        </div>
      </section>

      {/* Trust features */}
      <section className="grid gap-3 sm:grid-cols-2">
        <TrustCard
          icon={<ShieldCheck size={19} />}
          title="Shop with more confidence"
          description="Look out for verified vendor information on product listings."
        />

        <TrustCard
          icon={<BadgeCheck size={19} />}
          title="Discover trusted sellers"
          description="Review vendor details before choosing who to buy from."
        />
      </section>

      {/* Featured products */}
      <section id="featured-products" className="scroll-mt-24">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-[#E5C76B]">
              <Sparkles size={14} />
              CURATED FOR YOU
            </div>

            <h2 className="mt-2 text-2xl font-semibold tracking-tight text-[#F5F1E8]">
              Discover something good
            </h2>

            <p className="mt-1 text-sm text-gray-400">
              Explore products listed by Verivo vendors.
            </p>
          </div>

          <Link
            href="/shop"
            className="inline-flex items-center gap-2 text-sm font-semibold text-[#E5C76B] transition hover:text-[#D4AF37]"
          >
            View all products
            <ArrowRight size={16} />
          </Link>
        </div>

        {/* Category pills */}
        <div className="mt-5 flex gap-2 overflow-x-auto pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {categories.map((category) => {
            const active = activeCategory === category;

            return (
              <button
                key={category}
                type="button"
                onClick={() => setActiveCategory(category)}
                aria-pressed={active}
                className={`shrink-0 rounded-full border px-4 py-2 text-sm transition ${
                  active
                    ? "border-[#D4AF37] bg-[#D4AF37] text-[#080B12]"
                    : "border-white/10 bg-[#111722] text-gray-300 hover:border-[#D4AF37]/50 hover:text-[#E5C76B]"
                }`}
              >
                {category}
              </button>
            );
          })}
        </div>

        {categoryQuery && (
          <p className="mt-3 text-xs text-gray-500">
            Category selected: {categoryQuery}. Category-specific results
            will appear when the shop API supports category filtering.
          </p>
        )}

        {/* Error state */}
        {error && (
          <div className="mt-6 flex flex-col gap-3 rounded-2xl border border-red-500/20 bg-red-500/[0.06] p-5 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-red-300">{error}</p>

            <button
              type="button"
              onClick={() => void loadProducts()}
              disabled={loading}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-red-400/20 px-4 py-2.5 text-sm font-medium text-red-300 transition hover:bg-red-500/10 disabled:opacity-50"
            >
              <RefreshCw size={15} />
              Try again
            </button>
          </div>
        )}

        {/* Loading state */}
        {loading ? (
          <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 xl:grid-cols-4">
            {Array.from({ length: 8 }).map((_, index) => (
              <div
                key={index}
                className="overflow-hidden rounded-2xl border border-white/[0.07] bg-[#0B0F18] p-3"
              >
                <div className="aspect-[4/3] animate-pulse rounded-xl bg-white/[0.06]" />
                <div className="mt-4 h-3 w-2/3 animate-pulse rounded bg-white/[0.06]" />
                <div className="mt-2 h-3 w-1/2 animate-pulse rounded bg-white/[0.06]" />
                <div className="mt-4 h-4 w-1/3 animate-pulse rounded bg-white/[0.06]" />
              </div>
            ))}
          </div>
        ) : !error && products.length === 0 ? (
          /* Empty state */
          <div className="mt-6 rounded-2xl border border-dashed border-white/10 bg-[#0B0F18] px-5 py-12 text-center">
            <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#D4AF37]/10 text-[#E5C76B]">
              <ShoppingBag size={27} />
            </span>

            <h3 className="mt-4 font-semibold text-[#F5F1E8]">
              New finds are on their way
            </h3>

            <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-gray-400">
              There are no featured products to show right now. Explore the
              marketplace to see what is available.
            </p>

            <Link
              href="/shop"
              className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#D4AF37] px-4 py-3 text-sm font-semibold text-[#080B12] transition hover:bg-[#E5C76B]"
            >
              Browse marketplace
              <ArrowRight size={16} />
            </Link>
          </div>
        ) : (
          !error && (
            <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 xl:grid-cols-4">
              {products.map((product) => (
                <article
                  key={product.id}
                  className="group overflow-hidden rounded-2xl border border-white/[0.07] bg-[#0B0F18] transition duration-300 hover:-translate-y-1 hover:border-[#D4AF37]/40 hover:shadow-xl hover:shadow-black/20"
                >
                  <Link
                    href={`/shop/${product.slug}`}
                    className="block"
                  >
                    <div className="relative aspect-[4/3] overflow-hidden bg-[#111722]">
                      {product.image_url ? (
                        <img
                          src={product.image_url}
                          alt={product.name}
                          loading="lazy"
                          className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                        />
                      ) : (
                        <div className="flex h-full items-center justify-center text-gray-500">
                          <ShoppingBag size={32} />
                        </div>
                      )}

                      <span className="absolute left-3 top-3 rounded-full border border-white/10 bg-[#080B12]/85 px-2.5 py-1 text-[10px] font-semibold text-[#E5C76B] backdrop-blur">
                        Featured
                      </span>
                    </div>

                    <div className="p-3 sm:p-4">
                      <p className="truncate text-sm font-semibold text-[#F5F1E8]">
                        {product.name}
                      </p>

                      <div className="mt-1 flex min-w-0 items-center gap-1.5 text-xs text-gray-500">
                        <span className="truncate">
                          {product.vendor?.name ?? "Verivo vendor"}
                        </span>

                        {product.vendor?.verified && (
                          <BadgeCheck
                            size={14}
                            className="shrink-0 text-[#E5C76B]"
                          />
                        )}
                      </div>

                      <div className="mt-4 flex items-center justify-between gap-2">
                        <p className="truncate text-sm font-bold text-[#E5C76B] sm:text-base">
                          {formatPrice(
                            Number(product.price),
                            product.currency || "NGN",
                          )}
                        </p>

                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-white/10 bg-[#111722] text-gray-300 transition group-hover:border-[#D4AF37]/40 group-hover:bg-[#D4AF37] group-hover:text-[#080B12]">
                          <ArrowUpRight size={16} />
                        </span>
                      </div>
                    </div>
                  </Link>
                </article>
              ))}
            </div>
          )
        )}
      </section>

      {/* Helpful footer card */}
      <section className="flex flex-col gap-4 rounded-2xl border border-[#D4AF37]/15 bg-[#0B0F18] p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
        <div className="flex items-start gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#D4AF37]/10 text-[#E5C76B]">
            <Clock3 size={20} />
          </span>

          <div>
            <h3 className="font-semibold text-[#F5F1E8]">
              Shopping should feel simple.
            </h3>

            <p className="mt-1 text-sm leading-6 text-gray-400">
              Keep your delivery details updated to make checkout easier.
            </p>
          </div>
        </div>

        <Link
          href="/addresses"
          className="inline-flex shrink-0 items-center gap-2 text-sm font-semibold text-[#E5C76B] transition hover:text-[#D4AF37]"
        >
          Manage addresses
          <ArrowRight size={16} />
        </Link>
      </section>
    </div>
  );
}

function Shortcut({
  href,
  icon,
  title,
  description,
}: {
  href: string;
  icon: ReactNode;
  title: string;
  description: string;
}) {
  return (
    <Link
      href={href}
      className="group rounded-2xl border border-white/[0.07] bg-[#0B0F18] p-4 transition hover:-translate-y-0.5 hover:border-[#D4AF37]/30 hover:bg-[#101520] sm:p-5"
    >
      <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#D4AF37]/10 bg-[#D4AF37]/10 text-[#E5C76B] transition group-hover:bg-[#D4AF37] group-hover:text-[#080B12]">
        {icon}
      </span>

      <h3 className="mt-4 text-sm font-semibold text-[#F5F1E8]">
        {title}
      </h3>

      <p className="mt-1 text-xs leading-5 text-gray-400">
        {description}
      </p>
    </Link>
  );
}

function TrustCard({
  icon,
  title,
  description,
}: {
  icon: ReactNode;
  title: string;
  description: string;
}) {
  return (
    <div className="flex items-start gap-3 rounded-2xl border border-white/[0.07] bg-[#0B0F18] p-4">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#D4AF37]/10 bg-[#D4AF37]/10 text-[#E5C76B]">
        {icon}
      </span>

      <div>
        <h3 className="text-sm font-semibold text-[#F5F1E8]">
          {title}
        </h3>

        <p className="mt-1 text-xs leading-5 text-gray-400">
          {description}
        </p>
      </div>
    </div>
  );
}

