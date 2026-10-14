
import { cookies } from "next/headers";
import Link from "next/link";
import {
  ArrowDownRight,
  ArrowUpRight,
  Bell,
  Box,
  ClipboardList,
  ExternalLink,
  LayoutDashboard,
  Package,
  Settings2,
  ShieldCheck,
  ShoppingBag,
  Store,
  Wallet,
} from "lucide-react";
import { createClient } from "@/libs/supabase/server";

export const dynamic = "force-dynamic";

const navigation = [
  { label: "Overview", href: "/vendor/dashboard", icon: LayoutDashboard },
  { label: "Products", href: "/vendor/dashboard#products", icon: Package },
  { label: "Orders", href: "/vendor/dashboard#orders", icon: ShoppingBag },
  { label: "My store", href: "/vendor/dashboard#store", icon: Store },
  { label: "Verification", href: "/vendor/dashboard#store", icon: Store },

];

function SectionHeading({
  eyebrow,
  title,
}: {
  eyebrow: string;
  title: string;
}) {
  return (
    <div>
      <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#D4AF37]">
        {eyebrow}
      </p>
      <h2 className="mt-2 text-lg font-semibold text-[#F5F1E8]">
        {title}
      </h2>
    </div>
  );
}

function EmptyState({
  icon: Icon,
  title,
  description,
}: {
  icon: typeof Package;
  title: string;
  description: string;
}) {
  return (
    <div className="flex flex-col items-center justify-center px-5 py-10 text-center">
      <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-white/10 bg-white/[0.03]">
        <Icon size={21} className="text-[#D4AF37]" />
      </div>
      <h3 className="mt-4 text-sm font-semibold text-[#F5F1E8]">
        {title}
      </h3>
      <p className="mt-2 max-w-sm text-xs leading-6 text-[#858A95]">
        {description}
      </p>
    </div>
  );
}

export default async function VendorDashboardPage() {
  const cookieStore = await cookies();
  const supabase = createClient(cookieStore);

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#080B12] px-5 text-[#F5F1E8]">
        <div className="text-center">
          <h1 className="text-xl font-semibold">Sign in required</h1>
          <p className="mt-2 text-sm text-[#A8A29A]">
            Sign in to access your vendor workspace.
          </p>
          <Link
            href="/login"
            className="mt-5 inline-flex rounded-xl bg-[#D4AF37] px-5 py-3 text-sm font-semibold text-[#080B12]"
          >
            Sign in
          </Link>
        </div>
      </main>
    );
  }

  const { data: store, error } = await supabase
    .from("stores")
    .select("id, name, slug, status, description, created_at")
    .eq("owner_id", user.id)
    .maybeSingle();

  if (error) {
    throw new Error("Unable to load your store.");
  }

  let productCount = 0;
  let activeProductCount = 0;

  if (store) {
    const { count, error: productError } = await supabase
      .from("products")
      .select("id", { count: "exact", head: true })
      .eq("store_id", store.id);

    if (productError) {
      throw new Error("Unable to load your product statistics.");
    }

    productCount = count ?? 0;

    const { count: activeCount, error: activeError } = await supabase
      .from("products")
      .select("id", { count: "exact", head: true })
      .eq("store_id", store.id)
      .eq("status", "active");

    if (activeError) {
      throw new Error("Unable to load active product statistics.");
    }

    activeProductCount = activeCount ?? 0;
  }

  const storeIsActive = store?.status === "active";

  const stats = [
    {
      label: "Total products",
      value: store ? String(productCount) : "—",
      note: store ? "Products in your catalogue" : "Set up your store first",
      icon: Package,
    },
    {
      label: "Active listings",
      value: store ? String(activeProductCount) : "—",
      note: "Currently published products",
      icon: Box,
    },
    {
      label: "Orders",
      value: "—",
      note: "Order tracking coming next",
      icon: ShoppingBag,
    },
    {
      label: "Sales revenue",
      value: "—",
      note: "Available when sales tracking is built",
      icon: Wallet,
    },
  ];

  return (
    <main className="min-h-screen bg-[#080B12] text-[#F5F1E8]">
      <div className="flex min-h-screen">
        {/* Sidebar */}
        <aside className="hidden w-64 shrink-0 border-r border-white/[0.07] bg-[#0A0E16] lg:flex lg:flex-col">
          <Link href="/vendor/dashboard" className="flex h-[76px] items-center gap-3 border-b border-white/[0.07] px-6">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#D4AF37] text-[#080B12]">
              <Store size={21} />
            </div>
            <div>
              <p className="text-lg font-bold tracking-tight">
                Verivo<span className="text-[#D4AF37]">.</span>
              </p>
              <p className="text-[10px] uppercase tracking-[0.17em] text-[#858A95]">
                Seller centre
              </p>
            </div>
          </Link>

          <div className="px-4 pt-8">
            <p className="mb-3 px-3 text-[10px] font-semibold uppercase tracking-[0.18em] text-[#626977]">
              Workspace
            </p>

            <nav className="space-y-1">
              {navigation.map(({ label, href, icon: Icon }, index) => (
                <Link
                  key={label}
                  href={href}
                  className={`flex items-center gap-3 rounded-xl px-3 py-3 text-sm transition ${
                    index === 0
                      ? "border border-[#D4AF37]/15 bg-[#D4AF37]/10 font-medium text-[#E5C76B]"
                      : "text-[#A8A29A] hover:bg-white/[0.04] hover:text-white"
                  }`}
                >
                  <Icon size={18} />
                  {label}
                </Link>
              ))}
            </nav>
          </div>

          <div className="mt-auto p-4">
            <div className="rounded-2xl border border-white/[0.07] bg-white/[0.02] p-4">
              <div className="flex items-center gap-2">
                <ShieldCheck size={17} className="text-[#D4AF37]" />
                <span className="text-xs font-medium">Seller protection</span>
              </div>
              <p className="mt-2 text-xs leading-5 text-[#858A95]">
                Complete verification to prepare your store for selling.
              </p>
              <Link
                href="/vendor/dashboard#store"
                className="mt-3 inline-flex items-center gap-2 text-xs font-semibold text-[#E5C76B]"
              >
                View store status <ExternalLink size={12} />
              </Link>
            </div>
          </div>
        </aside>

        {/* Main workspace */}
        <div className="min-w-0 flex-1">
          <header className="sticky top-0 z-10 flex h-[76px] items-center justify-between border-b border-white/[0.07] bg-[#080B12]/95 px-5 backdrop-blur-xl sm:px-8">
            <div>
              <p className="text-xs text-[#858A95]">Vendor workspace</p>
              <p className="mt-1 text-sm font-semibold">
                {store?.name ?? "Store setup"}
              </p>
            </div>

            <div className="flex items-center gap-3">
              <div className="hidden rounded-full border border-white/10 px-3 py-1.5 text-[11px] text-[#A8A29A] sm:block">
                {store?.status ?? "No store"}
              </div>
              <button
                type="button"
                aria-label="Notifications"
                title="Notifications"
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 text-[#A8A29A] transition hover:bg-white/[0.05] hover:text-white"
              >
                <Bell size={18} />
              </button>
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#D4AF37]/15 text-sm font-bold text-[#E5C76B]">
                {(user.email?.[0] ?? "V").toUpperCase()}
              </div>
            </div>
          </header>

          <div className="mx-auto max-w-[1500px] space-y-8 p-5 sm:p-8 xl:p-10">
            {/* Welcome */}
            <section className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
              <div>
                <p className="text-xs font-medium uppercase tracking-[0.18em] text-[#D4AF37]">
                  Overview
                </p>
                <h1 className="mt-3 text-2xl font-semibold tracking-tight sm:text-3xl">
                  Welcome to your workspace.
                </h1>
                <p className="mt-2 text-sm leading-6 text-[#858A95]">
                  Manage your store, products and business activity from one place.
                </p>
              </div>

              {store && (
                <Link
                  href="/vendor/dashboard#products"
                  className="inline-flex w-fit items-center justify-center gap-2 rounded-xl bg-[#D4AF37] px-5 py-3 text-sm font-semibold text-[#080B12] transition hover:bg-[#E5C76B]"
                >
                  <Package size={17} />
                  View products
                </Link>
              )}

              {!store && (
                <Link
                  href="/vendor/onboarding"
                  className="inline-flex w-fit items-center justify-center gap-2 rounded-xl bg-[#D4AF37] px-5 py-3 text-sm font-semibold text-[#080B12] transition hover:bg-[#E5C76B]"
                >
                  Set up your store <ArrowUpRight size={17} />
                </Link>
              )}
            </section>

            {/* Store review banner */}
            {store?.status === "pending" && (
              <section className="relative overflow-hidden rounded-2xl border border-[#D4AF37]/20 bg-gradient-to-r from-[#D4AF37]/10 via-[#D4AF37]/[0.04] to-transparent p-5 sm:p-6">
                <div className="absolute right-0 top-0 h-32 w-32 rounded-full bg-[#D4AF37]/[0.06] blur-3xl" />
                <div className="relative flex flex-col gap-4 sm:flex-row sm:items-start">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#D4AF37]/20 bg-[#D4AF37]/10">
                    <ShieldCheck className="text-[#E5C76B]" size={22} />
                  </div>
                  <div className="flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="font-semibold">Your store is under review</h2>
                      <span className="rounded-full border border-[#D4AF37]/30 bg-[#D4AF37]/10 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide text-[#E5C76B]">
                        Pending review
                      </span>
                    </div>
                    <p className="mt-2 max-w-2xl text-sm leading-6 text-[#A8A29A]">
                      Your store has been submitted successfully. While approval is
                      pending, your public store and product publishing should remain
                      restricted. We'll show your approved selling options here when
                      your status changes.
                    </p>
                  </div>
                </div>
              </section>
            )}

            {store?.status === "suspended" && (
              <section className="rounded-2xl border border-red-400/20 bg-red-400/[0.05] p-5">
                <p className="font-semibold text-red-300">Store suspended</p>
                <p className="mt-2 text-sm leading-6 text-[#A8A29A]">
                  Your store is currently suspended. Contact the marketplace
                  administrator for assistance.
                </p>
              </section>
            )}

            {/* Stats */}
            <section className="grid gap-4 sm:grid-cols-2 2xl:grid-cols-4">
              {stats.map(({ label, value, note, icon: Icon }) => (
                <div
                  key={label}
                  className="rounded-2xl border border-white/[0.07] bg-[#0D121C] p-5 transition hover:border-white/[0.13]"
                >
                  <div className="flex items-start justify-between">
                    <p className="text-xs font-medium text-[#A8A29A]">{label}</p>
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/[0.04] text-[#D4AF37]">
                      <Icon size={18} />
                    </div>
                  </div>
                  <p className="mt-5 text-3xl font-semibold tracking-tight">
                    {value}
                  </p>
                  <p className="mt-2 text-xs text-[#858A95]">{note}</p>
                </div>
              ))}
            </section>

            {/* Main content grid */}
            <div className="grid gap-6 2xl:grid-cols-[1.5fr_1fr]">
              <section
                id="products"
                className="scroll-mt-24 overflow-hidden rounded-2xl border border-white/[0.07] bg-[#0D121C]"
              >
                <div className="flex items-center justify-between border-b border-white/[0.07] px-5 py-5 sm:px-6">
                  <SectionHeading
                    eyebrow="Catalogue"
                    title="Your products"
                  />
                  <Package className="text-[#D4AF37]" size={19} />
                </div>

                {store && productCount > 0 ? (
                  <div className="p-5 sm:p-6">
                    <p className="text-sm text-[#A8A29A]">
                      You have {productCount} product{productCount === 1 ? "" : "s"}{" "}
                      in your catalogue, including {activeProductCount} active{" "}
                      listing{activeProductCount === 1 ? "" : "s"}.
                    </p>
                    <p className="mt-3 text-xs leading-5 text-[#858A95]">
                      Product editing and inventory management will be available
                      in the dedicated product-management section.
                    </p>
                  </div>
                ) : (
                  <EmptyState
                    icon={Package}
                    title={store ? "Your catalogue is empty" : "Your store comes first"}
                    description={
                      store
                        ? "Your product catalogue is ready for the next stage. Product creation will be enabled with the approval workflow."
                        : "Complete your store setup before preparing your product catalogue."
                    }
                  />
                )}
              </section>

              <section
                id="orders"
                className="scroll-mt-24 overflow-hidden rounded-2xl border border-white/[0.07] bg-[#0D121C]"
              >
                <div className="flex items-center justify-between border-b border-white/[0.07] px-5 py-5 sm:px-6">
                  <SectionHeading eyebrow="Fulfilment" title="Recent orders" />
                  <ClipboardList className="text-[#D4AF37]" size={19} />
                </div>
                <EmptyState
                  icon={ShoppingBag}
                  title="No order activity yet"
                  description="Your order history and fulfilment tools will appear here when order management is implemented."
                />
              </section>
            </div>

            {/* Store details */}
            <section
              id="store"
              className="scroll-mt-24 rounded-2xl border border-white/[0.07] bg-[#0D121C] p-5 sm:p-6"
            >
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <SectionHeading eyebrow="Business profile" title="Store information" />
                {store && (
                  <span className="w-fit rounded-full border border-white/10 px-3 py-1.5 text-xs capitalize text-[#A8A29A]">
                    {store.status}
                  </span>
                )}
              </div>

              {store ? (
                <div className="mt-6 grid gap-5 border-t border-white/[0.07] pt-5 sm:grid-cols-2 xl:grid-cols-3">
                  <div>
                    <p className="text-xs text-[#858A95]">Store name</p>
                    <p className="mt-2 text-sm font-medium">{store.name}</p>
                  </div>
                  <div>
                    <p className="text-xs text-[#858A95]">Store slug</p>
                    <p className="mt-2 break-all text-sm font-medium text-[#E5C76B]">
                      {store.slug}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-[#858A95]">Storefront</p>
                    <p className="mt-2 text-sm text-[#A8A29A]">
                      {storeIsActive
                        ? "Store approved"
                        : "Not publicly available yet"}
                    </p>
                  </div>
                  <div className="sm:col-span-2 xl:col-span-3">
                    <p className="text-xs text-[#858A95]">Description</p>
                    <p className="mt-2 text-sm leading-6 text-[#A8A29A]">
                      {store.description || "No store description added."}
                    </p>
                  </div>
                </div>
              ) : (
                <p className="mt-5 text-sm text-[#A8A29A]">
                  You haven't created a store yet.
                </p>
              )}
            </section>

            {/* Quick links */}
            <section className="grid gap-4 sm:grid-cols-2">
              <Link
                href="/vendor/dashboard#store"
                className="group flex items-center gap-4 rounded-2xl border border-white/[0.07] bg-[#0D121C] p-5 transition hover:border-[#D4AF37]/30"
              >
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#D4AF37]/10 text-[#D4AF37]">
                  <Settings2 size={20} />
                </div>
                <div className="flex-1">
                  <p className="text-sm font-semibold">Store details</p>
                  <p className="mt-1 text-xs text-[#858A95]">
                    Review your business information
                  </p>
                </div>
                <ArrowUpRight
                  size={17}
                  className="text-[#858A95] transition group-hover:text-[#E5C76B]"
                />
              </Link>

              <div className="flex items-center gap-4 rounded-2xl border border-white/[0.07] bg-[#0D121C] p-5">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/[0.04] text-[#A8A29A]">
                  <ShieldCheck size={20} />
                </div>
                <div>
                  <p className="text-sm font-semibold">Verification</p>
                  <p className="mt-1 text-xs text-[#858A95]">
                    {store?.status === "active"
                      ? "Your store is approved"
                      : "Your store approval is pending"}
                  </p>
                </div>
              </div>
            </section>

            <footer className="flex flex-col justify-between gap-2 border-t border-white/[0.07] pt-5 text-[11px] text-[#626977] sm:flex-row">
              <p>© {new Date().getFullYear()} Verivo. Seller workspace.</p>
              <p>Built for better commerce.</p>
            </footer>
          </div>
        </div>
      </div>
    </main>
  );
}
