
import Link from "next/link";
import { redirect } from "next/navigation";
import { cookies } from "next/headers";

import { createClient } from "@/libs/supabase/server";
import EditProductForm from "./edit-product-form";
import ProductImageUploader from "@/components/vendor/product-image-uploader";

export const dynamic = "force-dynamic";

type EditProductPageProps = {
  params: Promise<{ productId: string }>;
};

export default async function EditProductPage({
  params,
}: EditProductPageProps) {
  const { productId } = await params;

  const cookieStore = await cookies();
  const supabase = await createClient(cookieStore);

  // 1. Require an authenticated user.
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    redirect("/login");
  }

  // 2. Confirm that the user has the vendor role.
  const { data: userRole, error: roleError } = await supabase
    .from("user_roles")
    .select("role")
    .eq("user_id", user.id)
    .maybeSingle();

  if (roleError || userRole?.role !== "vendor") {
    redirect("/vendor/onboarding");
  }

  // 3. Find the store owned by this vendor.
  const { data: store, error: storeError } = await supabase
    .from("stores")
    .select("id, name, status")
    .eq("owner_id", user.id)
    .maybeSingle();

  if (storeError || !store) {
    redirect("/vendor/onboarding");
  }

  // 4. Load only the requested product belonging to this store.
  const { data: product, error: productError } = await supabase
    .from("products")
    .select(`
      id,
      store_id,
      category_id,
      name,
      slug,
      description,
      price,
      currency,
      stock_quantity,
      status,
      created_at,
      updated_at
    `)
    .eq("id", productId)
    .eq("store_id", store.id)
    .maybeSingle();

  if (productError || !product) {
    redirect("/vendor/dashboard/products");
  }

  // 5. Load available categories for the category selector.
  const { data: categories, error: categoriesError } = await supabase
    .from("categories")
    .select("id, name, slug")
    .eq("is_active", true)
    .order("name", { ascending: true });

  if (categoriesError) {
    return (
      <main className="min-h-screen bg-[#090909] px-5 py-12 text-white">
        <div className="mx-auto max-w-3xl rounded-2xl border border-red-500/20 bg-red-500/5 p-6">
          <h1 className="text-lg font-semibold">
            Unable to load categories
          </h1>
          <p className="mt-2 text-sm text-zinc-400">
            We could not load the product categories. Please try again.
          </p>
          <Link
            href="/vendor/dashboard/products"
            className="mt-5 inline-flex text-sm font-medium text-amber-400 hover:text-amber-300"
          >
            Back to products
          </Link>
        </div>
      </main>
    );
  }

  const storeIsActive = store.status === "active";

  return (
    <main className="min-h-screen bg-[#090909] px-4 py-8 text-white sm:px-6 lg:px-8">
      <div className="mx-auto max-w-3xl">
        <Link
          href="/vendor/dashboard/products"
          className="inline-flex items-center gap-2 text-sm text-zinc-400 transition hover:text-amber-400"
        >
          <span aria-hidden="true">←</span>
          Back to product catalogue
        </Link>

        <header className="mt-8">
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-amber-400">
            Vendor dashboard
          </p>

          <h1 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">
            Edit product
          </h1>

          <p className="mt-3 text-sm leading-6 text-zinc-400">
            Update the details, pricing, category, and available stock
            for <span className="text-zinc-200">{product.name}</span>.
          </p>
        </header>

        {!storeIsActive && (
          <div className="mt-6 rounded-xl border border-amber-400/20 bg-amber-400/5 p-4 text-sm text-amber-200">
            Your store is not active. Product updates are disabled until
            your store becomes active.
          </div>
        )}

        <section className="mt-8 rounded-2xl border border-white/10 bg-[#101010] p-5 sm:p-8">
          <EditProductForm
            product={{
              id: product.id,
              name: product.name,
              description: product.description,
              price: Number(product.price),
              stock_quantity: product.stock_quantity,
              category_id: product.category_id,
              status: product.status,
            }}
            categories={categories ?? []}
            storeIsActive={storeIsActive}
          />
          <ProductImageUploader productId={product.id} />
        </section>
      </div>
    </main>
  );
}
