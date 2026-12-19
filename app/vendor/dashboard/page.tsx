
import { cookies } from "next/headers";
import Link from "next/link";
import { redirect } from "next/navigation";
import {
  ArrowUpRight,
  Bell,
  Box,
  ClipboardList,
  Package,
  PackagePlus,
  Settings2,
  ShieldCheck,
  ShoppingBag,
  Store,
  Wallet,
} from "lucide-react";
import { createClient } from "@/libs/supabase/server";
import VendorDashboardSidebar from "@/components/vendor/vendor-dashboard-sidebar";

export const dynamic = "force-dynamic";

export default async function VendorDashboardPage() {
  const cookieStore = await cookies();
  const supabase = createClient(cookieStore);

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) redirect("/login");

  const { data: roleRecord } = await supabase
    .from("user_roles")
    .select("role")
    .eq("user_id", user.id)
    .maybeSingle();

  if (roleRecord?.role !== "vendor") redirect("/");

  const { data: store, error: storeError } = await supabase.rpc("get_my_store_summary");

  if (storeError) throw new Error("Unable to load your store.");

  if (!store) redirect("/vendor/onboarding");

  const { data: products, error: productsError } = await supabase
    .from("products")
    .select("id, status, stock_quantity")
    .eq("store_id", store.id);

  if (productsError) {
    throw new Error("Unable to load your product statistics.");
  }

  const productList = products ?? [];
  const totalProducts = productList.length;
  const activeProducts = productList.filter(
    (product) => product.status === "active"
  ).length;
  const draftProducts = productList.filter(
    (product) => product.status === "draft"
  ).length;
  const outOfStock = productList.filter(
    (product) => product.stock_quantity === 0
  ).length;

  const storeIsActive = store.status === "active";


  const stats = [
    {
      label: "Total products",
      value: totalProducts,
      icon: Package,
    },
    {
      label: "Active listings",
      value: activeProducts,
      icon: ShoppingBag,
    },
    {
      label: "Draft products",
      value: draftProducts,
      icon: Box,
    },
    {
      label: "Out of stock",
      value: outOfStock,
      icon: Wallet,
    },
  ];

  return (
    <main className="min-h-screen bg-[#080B12] text-[#F5F1E8]">
      <div className="mx-auto flex min-h-screen max-w-[1600px]">
        <VendorDashboardSidebar totalProducts={totalProducts} />

        <div className="min-w-0 flex-1 px-5 py-7 sm:px-8 xl:px-10">
          <header className="flex items-center justify-between gap-4 border-b border-white/[0.07] pb-6">
            <div>
              <p className="text-xs text-[#858A95]">Vendor workspace</p>
              <h1 className="mt-1 text-2xl font-semibold sm:text-3xl">
                Dashboard
              </h1>
            </div>

            <div className="flex items-center gap-3">
              <span className="hidden rounded-full border border-white/10 px-3 py-2 text-xs text-[#A8A29A] sm:inline-flex sm:items-center sm:gap-2">
                <span
                  className={`h-2 w-2 rounded-full ${
                    storeIsActive ? "bg-emerald-400" : "bg-amber-400"
                  }`}
                />
                {store.status}
              </span>
              <button
                type="button"
                aria-label="Notifications"
                className="rounded-xl border border-white/10 p-3 text-[#A8A29A] transition hover:text-white"
              >
                <Bell size={17} />
              </button>
            </div>
          </header>

          <section className="mt-8 flex flex-col justify-between gap-5 rounded-2xl border border-[#D4AF37]/20 bg-gradient-to-br from-[#D4AF37]/10 to-transparent p-6 sm:flex-row sm:items-center sm:p-8">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#D4AF37]">
                Welcome back
              </p>
              <h2 className="mt-3 text-2xl font-semibold sm:text-3xl">
                {store.name}
              </h2>
              <p className="mt-2 max-w-xl text-sm leading-6 text-[#A8A29A]">
                Manage your products, monitor your inventory, and keep your
                store catalogue up to date.
              </p>
            </div>

            {storeIsActive && (
              <Link
                href="/vendor/dashboard/products/new"
                className="inline-flex w-fit shrink-0 items-center gap-2 rounded-xl bg-[#D4AF37] px-5 py-3 text-sm font-semibold text-[#080B12] transition hover:bg-[#E5C76B]"
              >
                <PackagePlus size={17} />
                Add product
              </Link>
            )}
          </section>

          {!storeIsActive && (
            <section className="mt-6 flex gap-3 rounded-2xl border border-amber-400/20 bg-amber-400/[0.05] p-5">
              <ShieldCheck
                size={21}
                className="mt-0.5 shrink-0 text-amber-300"
              />
              <div>
                <h2 className="text-sm font-semibold">
                  Store status: {store.status}
                </h2>
                <p className="mt-2 text-sm leading-6 text-[#A8A29A]">
                  Your store must be approved and active before you can create
                  products. You can still review your existing catalogue.
                </p>
                <Link
                  href="/vendor/verification"
                  className="mt-3 inline-flex items-center gap-2 text-xs font-semibold text-[#E5C76B]"
                >
                  Check verification <ArrowUpRight size={14} />
                </Link>
              </div>
            </section>
          )}

          <section className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {stats.map(({ label, value, icon: Icon }) => (
              <div
                key={label}
                className="rounded-2xl border border-white/[0.07] bg-[#0D121C] p-5"
              >
                <div className="flex items-center justify-between">
                  <p className="text-xs text-[#A8A29A]">{label}</p>
                  <Icon size={19} className="text-[#D4AF37]" />
                </div>
                <p className="mt-4 text-3xl font-semibold">{value}</p>
              </div>
            ))}
          </section>

          <section
            id="products"
            className="mt-8 rounded-2xl border border-white/[0.07] bg-[#0D121C] p-6 sm:p-7"
          >
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <div>
                <h2 className="text-lg font-semibold">Product management</h2>
                <p className="mt-2 max-w-xl text-sm leading-6 text-[#858A95]">
                  View your saved products, edit product details, check stock,
                  and manage your catalogue from one place.
                </p>
              </div>
              <Link
                href="/vendor/dashboard/products"
                className="inline-flex w-fit items-center gap-2 rounded-xl border border-[#D4AF37]/30 px-4 py-3 text-sm font-medium text-[#E5C76B] transition hover:bg-[#D4AF37]/10"
              >
                Manage products <ArrowUpRight size={15} />
              </Link>
            </div>

            <div className="mt-6 grid gap-3 sm:grid-cols-3">
              <Link
                href="/vendor/dashboard/products"
                className="rounded-xl border border-white/[0.07] p-4 transition hover:border-[#D4AF37]/30"
              >
                <Package size={19} className="text-[#D4AF37]" />
                <p className="mt-3 text-sm font-medium">Your catalogue</p>
                <p className="mt-1 text-xs text-[#858A95]">
                  {totalProducts} saved product{totalProducts === 1 ? "" : "s"}
                </p>
              </Link>

              <Link
                href="/vendor/dashboard/products"
                className="rounded-xl border border-white/[0.07] p-4 transition hover:border-[#D4AF37]/30"
              >
                <ShoppingBag size={19} className="text-[#D4AF37]" />
                <p className="mt-3 text-sm font-medium">Active listings</p>
                <p className="mt-1 text-xs text-[#858A95]">
                  {activeProducts} published product
                  {activeProducts === 1 ? "" : "s"}
                </p>
              </Link>

              <Link
                href="/vendor/dashboard/products"
                className="rounded-xl border border-white/[0.07] p-4 transition hover:border-[#D4AF37]/30"
              >
                <Box size={19} className="text-[#D4AF37]" />
                <p className="mt-3 text-sm font-medium">Drafts</p>
                <p className="mt-1 text-xs text-[#858A95]">
                  {draftProducts} unpublished product
                  {draftProducts === 1 ? "" : "s"}
                </p>
              </Link>
            </div>
          </section>

          <section
            id="store"
            className="mt-6 rounded-2xl border border-white/[0.07] bg-[#0D121C] p-6"
          >
            <div className="flex items-center gap-3">
              <Store size={19} className="text-[#D4AF37]" />
              <div>
                <h2 className="font-semibold">Store overview</h2>
                <p className="mt-1 text-xs text-[#858A95]">
                  {store.name} · {store.status}
                </p>
              </div>
            </div>
            <p className="mt-4 text-sm leading-6 text-[#858A95]">
              Product catalogue management is available below. Orders, sales,
              and earnings will be connected when those workflows are
              implemented.
            </p>
          </section>

          <section
            id="orders"
            className="mt-6 rounded-2xl border border-white/[0.07] bg-[#0D121C] p-6"
          >
            <div className="flex items-center gap-3">
              <ClipboardList size={19} className="text-[#D4AF37]" />
              <h2 className="font-semibold">Orders</h2>
            </div>
            <p className="mt-3 text-sm leading-6 text-[#858A95]">
              Order management will be available after the customer checkout
              and order-processing workflow is implemented.
            </p>
          </section>

          <footer className="mt-10 border-t border-white/[0.07] pt-5 text-xs text-[#626977]">
            © {new Date().getFullYear()} Verivo. Seller workspace.
          </footer>
        </div>
      </div>
    </main>
  );
}
