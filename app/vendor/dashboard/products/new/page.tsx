
import Link from "next/link";
import { ArrowLeft, PackagePlus } from "lucide-react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/libs/supabase/server";
import CreateProductForm from "./create-product-form";

export const dynamic = "force-dynamic";

export default async function NewProductPage() {
  const cookieStore = await cookies();
  const supabase = createClient(cookieStore);

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    redirect("/login");
  }

  const { data: role, error: roleError } = await supabase
    .from("user_roles")
    .select("role")
    .eq("user_id", user.id)
    .maybeSingle();

  if (roleError || role?.role !== "vendor") {
    redirect("/unauthorized");
  }

  const { data: store, error: storeError } = await supabase
    .from("stores")
    .select("id, name, status")
    .eq("owner_id", user.id)
    .maybeSingle();

  if (storeError) {
    throw new Error("Unable to load your store.");
  }

  if (!store) {
    redirect("/vendor/onboarding");
  }

  const { data: categories, error: categoryError } = await supabase
    .from("categories")
    .select("id, name")
    .eq("is_active", true)
    .order("name");

  if (categoryError) {
    throw new Error("Unable to load product categories.");
  }

  const canCreateProducts = store.status === "active";

  return (
    <main className="min-h-screen bg-[#080B12] px-4 py-8 text-[#F5F1E8] sm:px-6 lg:px-8">
      <div className="mx-auto max-w-4xl">
        <Link
          href="/vendor/dashboard#products"
          className="inline-flex items-center gap-2 text-sm text-[#A8A29A] transition hover:text-[#E5C76B]"
        >
          <ArrowLeft size={16} />
          Back to dashboard
        </Link>

        <header className="mt-8 flex items-start gap-4">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-[#D4AF37]/20 bg-[#D4AF37]/10">
            <PackagePlus size={23} className="text-[#E5C76B]" />
          </div>

          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#D4AF37]">
              Product catalogue
            </p>
            <h1 className="mt-2 text-2xl font-semibold sm:text-3xl">
              Add a new product
            </h1>
            <p className="mt-2 text-sm leading-6 text-[#858A95]">
              Add accurate product details to your Verivo store.
            </p>
          </div>
        </header>

        <div className="mt-8 rounded-2xl border border-white/[0.08] bg-[#0D121C] p-5 sm:p-8">
          {canCreateProducts ? (
            <CreateProductForm categories={categories ?? []} />
          ) : (
            <div className="rounded-xl border border-[#D4AF37]/20 bg-[#D4AF37]/[0.06] p-5">
              <h2 className="font-semibold text-[#E5C76B]">
                Your store is not active yet
              </h2>
              <p className="mt-2 text-sm leading-6 text-[#A8A29A]">
                Your store must be approved before you can create products.
                Your current store status is{" "}
                <span className="font-medium capitalize text-[#F5F1E8]">
                  {store.status}
                </span>
                .
              </p>
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
