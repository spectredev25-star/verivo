
import { cookies } from "next/headers";
import Link from "next/link";
import { redirect } from "next/navigation";
import {
  ArrowLeft,
  ArrowUpRight,
  Package,
  PackagePlus,
  RefreshCw,
  ShieldCheck,
  Store,
  Tag,
} from "lucide-react";
import { createClient } from "@/libs/supabase/server";
import { resolveProductImageUrl } from "@/libs/api/public-products";

export const dynamic = "force-dynamic";

function formatPrice(price: number, currency: string) {
  return new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency,
    maximumFractionDigits: 2,
  }).format(price);
}

function formatDate(date: string) {
  return new Intl.DateTimeFormat("en-NG", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date(date));
}

function StatusBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    draft: "border-amber-400/20 bg-amber-400/10 text-amber-300",
    active: "border-emerald-400/20 bg-emerald-400/10 text-emerald-300",
    archived: "border-white/10 bg-white/[0.05] text-[#A8A29A]",
  };

  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-1 text-[10px] font-semibold capitalize ${
        styles[status] ??
        "border-white/10 bg-white/[0.05] text-[#A8A29A]"
      }`}
    >
      {status}
    </span>
  );
}

export default async function VendorProductsPage() {
  const cookieStore = await cookies();
  const supabase = createClient(cookieStore);

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) redirect("/login");

  const { data: roleRecord, error: roleError } = await supabase
    .from("user_roles")
    .select("role")
    .eq("user_id", user.id)
    .maybeSingle();

  if (roleError) throw new Error("Unable to verify your vendor account.");
  if (roleRecord?.role !== "vendor") redirect("/");

  const { data: store, error: storeError } = await supabase
    .from("stores")
    .select("id, name, status")
    .eq("owner_id", user.id)
    .maybeSingle();

  if (storeError) throw new Error("Unable to load your store.");
  if (!store) redirect("/vendor/onboarding");

  const { data: products, error: productsError } = await supabase
    .from("products")
    .select(`
      id,
      name,
      slug,
      description,
      price,
      currency,
      stock_quantity,
      status,
      category_id,
      created_at,
      product_images (
        id,
        image_url,
        alt_text,
        display_order
      )
    `)
    .eq("store_id", store.id)
    .order("created_at", { ascending: false });

  if (productsError) {
    throw new Error("Unable to load your product catalogue.");
  }

  const { data: categories, error: categoriesError } = await supabase
    .from("categories")
    .select("id, name, slug");

  if (categoriesError) {
    throw new Error("Unable to load product categories.");
  }

  const categoryById = new Map(
    (categories ?? []).map((category) => [category.id, category.name])
  );

  const productList = await Promise.all((products ?? []).map(async (product) => {
    const orderedImages = [...(product.product_images ?? [])].sort(
      (a, b) => a.display_order - b.display_order
    );
    const firstImage = orderedImages[0];
    return {
      ...product,
      product_images: orderedImages,
      primaryImageUrl: firstImage
        ? await resolveProductImageUrl(supabase, firstImage.image_url)
        : null,
    };
  }));

  const totalProducts = productList.length;
  const activeProducts = productList.filter(
    (product) => product.status === "active"
  ).length;
  const draftProducts = productList.filter(
    (product) => product.status === "draft"
  ).length;
  const archivedProducts = productList.filter(
    (product) => product.status === "archived"
  ).length;
  const outOfStockProducts = productList.filter(
    (product) => product.stock_quantity === 0
  ).length;

  const storeIsActive = store.status === "active";

  const stats = [
    { label: "Total products", value: totalProducts, icon: Package },
    { label: "Active listings", value: activeProducts, icon: Store },
    { label: "Drafts", value: draftProducts, icon: RefreshCw },
    { label: "Out of stock", value: outOfStockProducts, icon: Tag },
  ];

  return (
    <main className="min-h-screen bg-[#080B12] text-[#F5F1E8]">
      <div className="mx-auto max-w-[1400px] space-y-8 px-5 py-8 sm:px-8 xl:px-10">
        <header className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
          <div>
            <Link
              href="/vendor/dashboard"
              className="inline-flex items-center gap-2 text-xs text-[#858A95] transition hover:text-[#E5C76B]"
            >
              <ArrowLeft size={14} />
              Back to dashboard
            </Link>

            <div className="mt-5 flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-[#D4AF37]/20 bg-[#D4AF37]/10 text-[#D4AF37]">
                <Package size={23} />
              </div>
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#D4AF37]">
                  Catalogue management
                </p>
                <h1 className="mt-1 text-2xl font-semibold tracking-tight sm:text-3xl">
                  Your products
                </h1>
              </div>
            </div>

            <p className="mt-3 max-w-xl text-sm leading-6 text-[#858A95]">
              Manage the products listed under {store.name}. Changes saved to
              your catalogue will appear here.
            </p>
          </div>

          {storeIsActive && (
            <Link
              href="/vendor/dashboard/products/new"
              className="inline-flex w-fit items-center justify-center gap-2 rounded-xl bg-[#D4AF37] px-5 py-3 text-sm font-semibold text-[#080B12] transition hover:bg-[#E5C76B]"
            >
              <PackagePlus size={17} />
              Add product
            </Link>
          )}
        </header>

        {!storeIsActive && (
          <section className="flex gap-3 rounded-2xl border border-[#D4AF37]/20 bg-[#D4AF37]/[0.05] p-5">
            <ShieldCheck
              size={21}
              className="mt-0.5 shrink-0 text-[#D4AF37]"
            />
            <div>
              <h2 className="text-sm font-semibold">
                Store status: {store.status}
              </h2>
              <p className="mt-2 text-sm leading-6 text-[#A8A29A]">
                Product creation and publishing are unavailable until your
                store is approved and active. You can still review your
                catalogue.
              </p>
            </div>
          </section>
        )}

        <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {stats.map(({ label, value, icon: Icon }) => (
            <div
              key={label}
              className="rounded-2xl border border-white/[0.07] bg-[#0D121C] p-5"
            >
              <div className="flex items-center justify-between">
                <p className="text-xs text-[#A8A29A]">{label}</p>
                <Icon size={18} className="text-[#D4AF37]" />
              </div>
              <p className="mt-4 text-3xl font-semibold">{value}</p>
            </div>
          ))}
        </section>

        <section className="overflow-hidden rounded-2xl border border-white/[0.07] bg-[#0D121C]">
          <div className="flex flex-col justify-between gap-3 border-b border-white/[0.07] px-5 py-5 sm:flex-row sm:items-center sm:px-6">
            <div>
              <h2 className="font-semibold">Product catalogue</h2>
              <p className="mt-1 text-xs text-[#858A95]">
                {totalProducts} product{totalProducts === 1 ? "" : "s"} found
                {archivedProducts > 0
                  ? ` · ${archivedProducts} archived`
                  : ""}
              </p>
            </div>
          </div>

          {productList.length === 0 ? (
            <div className="flex flex-col items-center px-5 py-16 text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-white/10 bg-white/[0.03]">
                <Package size={25} className="text-[#D4AF37]" />
              </div>
              <h3 className="mt-5 text-base font-semibold">
                Your catalogue is empty
              </h3>
              <p className="mt-2 max-w-sm text-sm leading-6 text-[#858A95]">
                Create your first product to start building your catalogue.
              </p>
              {storeIsActive && (
                <Link
                  href="/vendor/dashboard/products/new"
                  className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#D4AF37] px-5 py-3 text-sm font-semibold text-[#080B12] transition hover:bg-[#E5C76B]"
                >
                  <PackagePlus size={17} />
                  Create your first product
                </Link>
              )}
            </div>
          ) : (
            <div className="divide-y divide-white/[0.06]">
              {productList.map((product) => {
                const firstImage = product.product_images[0];

                const categoryName = product.category_id
                  ? categoryById.get(product.category_id) ?? "Uncategorised"
                  : "Uncategorised";

                return (
                  <article
                    key={product.id}
                    className="flex flex-col gap-4 p-5 transition hover:bg-white/[0.015] sm:flex-row sm:items-center sm:px-6"
                  >
                    <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-white/[0.07] bg-[#080B12]">
                      {product.primaryImageUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={product.primaryImageUrl ?? ""}
                          alt={firstImage.alt_text || product.name}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <Package size={25} className="text-[#626977]" />
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-semibold text-[#F5F1E8]">
                          {product.name}
                        </h3>
                        <StatusBadge status={product.status} />
                      </div>

                      <p className="mt-1 line-clamp-2 text-xs leading-5 text-[#858A95]">
                        {product.description || "No product description added."}
                      </p>

                      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-[#A8A29A]">
                        <span>
                          Category:{" "}
                          <span className="text-[#E5C76B]">
                            {categoryName}
                          </span>
                        </span>
                        <span>Added {formatDate(product.created_at)}</span>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-6 sm:justify-end">
                      <div className="sm:text-right">
                        <p className="font-semibold text-[#E5C76B]">
                          {formatPrice(
                            Number(product.price),
                            product.currency
                          )}
                        </p>
                        <p
                          className={`mt-2 text-xs ${
                            product.stock_quantity === 0
                              ? "text-red-300"
                              : product.stock_quantity <= 5
                                ? "text-amber-300"
                                : "text-[#858A95]"
                          }`}
                        >
                          {product.stock_quantity === 0
                            ? "Out of stock"
                            : `${product.stock_quantity} in stock`}
                        </p>
                      </div>

                      <Link
                        href={`/vendor/dashboard/products/${product.id}/edit`}
                        className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-[#D4AF37]/20 px-3 py-2 text-xs font-medium text-[#E5C76B] transition hover:bg-[#D4AF37]/10"
                      >
                        Edit <ArrowUpRight size={13} />
                      </Link>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        <footer className="flex flex-col justify-between gap-2 border-t border-white/[0.07] pt-5 text-[11px] text-[#626977] sm:flex-row">
          <p>© {new Date().getFullYear()} Verivo. Seller workspace.</p>
          <Link
            href="/vendor/dashboard"
            className="transition hover:text-[#E5C76B]"
          >
            Return to dashboard
          </Link>
        </footer>
      </div>
    </main>
  );
}
