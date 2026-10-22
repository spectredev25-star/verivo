
import { cookies } from "next/headers";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft, Package } from "lucide-react";
import { createClient } from "@/libs/supabase/server";
import EditProductForm from "./edit-product-form";

export const dynamic = "force-dynamic";

type EditProductPageProps = {
  params: Promise<{ productId: string }>;
};

export default async function EditProductPage({
  params,
}: EditProductPageProps) {
  const { productId } = await params;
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

  const { data: store, error: storeError } = await supabase
    .from("stores")
    .select("id, name, status")
    .eq("owner_id", user.id)
    .maybeSingle();

  if (storeError) throw new Error("Unable to load your store.");
  if (!store) redirect("/vendor/onboarding");

  const { data: product, error: productError } = await supabase
    .from("products")
    .select(
      "id, name, description, price, stock_quantity, category_id, status"
    )
    .eq("id", productId)
    .eq("store_id", store.id)
    .maybeSingle();

  if (productError) throw new Error("Unable to load this product.");
  if (!product) notFound();

  const { data: categories, error: categoriesError } = await supabase
    .from("categories")
    .select("id, name")
    .eq("is_active", true)
    .order("name", { ascending: true });

  if (categoriesError) {
    throw new Error("Unable to load product categories.");
  }

  return (
    <main className="min-h-screen bg-[#080B12] px-5 py-8 text-[#F5F1E8] sm:px-8">
      <div className="mx-auto max-w-3xl">
        <Link
          href="/vendor/dashboard/products"
          className="inline-flex items-center gap-2 text-xs text-[#858A95] transition hover:text-[#E5C76B]"
        >
          <ArrowLeft size={14} />
          Back to products
        </Link>

        <header className="mt-6 flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-[#D4AF37]/20 bg-[#D4AF37]/10 text-[#D4AF37]">
            <Package size={23} />
          </div>
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#D4AF37]">
              Catalogue management
            </p>
            <h1 className="mt-1 text-2xl font-semibold sm:text-3xl">
              Edit product
            </h1>
          </div>
        </header>

        <p className="mt-4 text-sm leading-6 text-[#858A95]">
          Update the details, price, category, and stock for{" "}
          <span className="font-medium text-[#F5F1E8]">{product.name}</span>.
        </p>

        {store.status !== "active" && (
          <div className="mt-6 rounded-xl border border-amber-400/20 bg-amber-400/[0.05] p-4 text-sm leading-6 text-amber-200">
            Your store is currently {store.status}. Editing is disabled until
            your store is active.
          </div>
        )}

        <section className="mt-8 rounded-2xl border border-white/[0.07] bg-[#0D121C] p-5 sm:p-7">
          <EditProductForm
            product={{
              id: product.id,
              name: product.name,
              description: product.description ?? "",
              price: Number(product.price),
              stock_quantity: product.stock_quantity,
              category_id: product.category_id ?? "",
            }}
            categories={categories ?? []}
            disabled={store.status !== "active"}
          />
        </section>
      </div>
    </main>
  );
}
