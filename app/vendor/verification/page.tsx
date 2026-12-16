
import Link from "next/link";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/libs/supabase/server";
import VendorVerificationForm from "@/components/vendor/vendor-verification-form";

export const dynamic = "force-dynamic";

export default async function VendorVerificationPage() {
  const cookieStore = await cookies();
  const supabase = createClient(cookieStore);

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const { data: role } = await supabase
    .from("user_roles")
    .select("role")
    .eq("user_id", user.id)
    .maybeSingle();

  if (role?.role !== "customer" && role?.role !== "vendor") redirect("/unauthorized");

  const { data: store, error: storeError } = await supabase
    .from("stores")
    .select("id, name, status")
    .eq("owner_id", user.id)
    .maybeSingle();

  if (storeError) {
    throw new Error("Unable to load your store.");
  }

  if (!store) {
    return (
      <main className="min-h-screen bg-[#080B12] px-5 py-12 text-[#F5F1E8]">
        <div className="mx-auto max-w-2xl">
          <h1 className="text-2xl font-semibold">Set up your store first</h1>
          <p className="mt-3 text-white/60">
            Complete store onboarding before applying for vendor verification.
          </p>
          <Link
            href="/vendor/onboarding"
            className="mt-6 inline-flex rounded-xl bg-[#D4AF37] px-5 py-3 font-semibold text-black"
          >
            Complete onboarding
          </Link>
        </div>
      </main>
    );
  }

  const { data: application, error: applicationError } = await supabase
    .from("vendor_verifications")
    .select("status, business_name, review_notes, created_at")
    .eq("store_id", store.id)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (applicationError) {
    throw new Error("Unable to load your verification status.");
  }

  const status = application?.status ?? "not_submitted";
  const alreadyApproved =
    status === "approved" && store.status === "active";
  const awaitingReview = status === "pending";
  const suspended = store.status === "suspended";

  return (
    <main className="min-h-screen bg-[#080B12] px-5 py-10 text-[#F5F1E8] sm:px-8">
      <div className="mx-auto max-w-3xl">
        <Link
          href={role?.role === "vendor" ? "/vendor/dashboard" : "/vendor/onboarding"}
          className="text-sm text-[#E5C76B] hover:underline"
        >
          ← Back to seller onboarding
        </Link>

        <div className="mt-8">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#E5C76B]">
            Verivo · Vendor verification
          </p>
          <h1 className="mt-3 text-3xl font-semibold">
            Verify your business
          </h1>
          <p className="mt-3 leading-7 text-white/60">
            Submit supporting evidence so our team can review your store
            before you begin selling on Verivo.
          </p>
        </div>

        <section className="mt-8 rounded-2xl border border-white/10 bg-[#0B0F18] p-5">
          <p className="text-sm text-white/50">Your store</p>
          <h2 className="mt-1 text-lg font-medium">{store.name}</h2>
          <p className="mt-2 text-sm text-white/60">
            Store status: <span className="capitalize">{store.status}</span>
          </p>

          {application && (
            <div className="mt-4 border-t border-white/10 pt-4">
              <p className="text-sm text-white/50">Latest application</p>
              <p className="mt-1 font-medium capitalize">
                {application.status}
              </p>
              {application.review_notes && (
                <p className="mt-2 text-sm leading-6 text-white/70">
                  Reviewer feedback: {application.review_notes}
                </p>
              )}
            </div>
          )}
        </section>

        {alreadyApproved ? (
          <div className="mt-6 rounded-xl border border-emerald-500/20 bg-emerald-500/10 p-5">
            <h2 className="font-semibold text-emerald-300">
              Your store is verified
            </h2>
            <p className="mt-2 text-sm text-white/70">
              Your store has been approved. You can continue to your vendor
              dashboard.
            </p>
          </div>
        ) : awaitingReview ? (
          <div className="mt-6 rounded-xl border border-amber-500/20 bg-amber-500/10 p-5">
            <h2 className="font-semibold text-amber-200">
              Application under review
            </h2>
            <p className="mt-2 text-sm leading-6 text-white/70">
              Your application has been received. You cannot submit another
              application while this one is pending.
            </p>
          </div>
        ) : suspended ? (
          <div className="mt-6 rounded-xl border border-red-500/20 bg-red-500/10 p-5">
            <h2 className="font-semibold text-red-300">Store suspended</h2>
            <p className="mt-2 text-sm text-white/70">
              Contact Verivo support for assistance with your store.
            </p>
          </div>
        ) : (
          <section className="mt-8">
            {status === "rejected" && (
              <p className="mb-4 text-sm leading-6 text-amber-200">
                Your previous application was rejected. Review the feedback
                above and submit corrected information or evidence.
              </p>
            )}
            <VendorVerificationForm />
          </section>
        )}
      </div>
    </main>
  );
}
