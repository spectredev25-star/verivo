import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/libs/supabase/server";
import VendorOnboardingForm from "@/components/vendor/onboarding-form";

export default async function VendorOnboardingPage() {
  const cookieStore = await cookies();
  const supabase = createClient(cookieStore);

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data: role, error: roleError } = await supabase
    .from("user_roles")
    .select("role")
    .eq("user_id", user.id)
    .maybeSingle();

  if (roleError || role?.role !== "customer") {
    redirect(role?.role === "vendor" ? "/vendor/dashboard" : "/unauthorized");
  }

  const { data: store, error: storeError } = await supabase
    .from("stores")
    .select("id")
    .eq("owner_id", user.id)
    .maybeSingle();

  if (storeError) {
    throw new Error("Unable to check your store application.");
  }

  if (store) {
    redirect("/vendor/verification");
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#080B12] px-4 py-10 text-[#F5F1E8]">
      <div className="w-full max-w-2xl">
        <div className="mb-8">
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-[#D4AF37]">
            Verivo Seller Centre
          </p>

          <h1 className="mt-3 text-3xl font-bold">
            Set up your store
          </h1>

          <p className="mt-3 text-sm leading-6 text-[#A8A29A]">
            Tell us about your business to begin your vendor application.
            Your store will remain pending until your verification is approved.
          </p>
        </div>

        <VendorOnboardingForm />
      </div>
    </main>
  );
}
