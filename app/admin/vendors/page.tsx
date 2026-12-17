
import Link from "next/link";
import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { createClient } from "@/libs/supabase/server";
import VendorReviewForm from "@/components/admin/vendor-review-form";

type AdminVendorStoreDetails = {
  id: string;
  name: string;
  slug: string;
  phone: string | null;
  address: string | null;
};

export const dynamic = "force-dynamic";

export default async function AdminVendorsPage() {
  const cookieStore = await cookies();
  const supabase = createClient(cookieStore);

  // 1. Authenticate the user.
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    redirect("/login");
  }

  // 2. Verify that the user is an administrator.
  const { data: role, error: roleError } = await supabase
    .from("user_roles")
    .select("role")
    .eq("user_id", user.id)
    .maybeSingle();

  if (roleError) {
    throw new Error("Unable to verify administrator access.");
  }

  if (role?.role !== "admin") {
    redirect("/vendor/dashboard");
  }

  // 3. Fetch vendor verification applications.
  const {
    data: applications,
    error: applicationsError,
  } = await supabase
    .from("vendor_verifications")
    .select(
      "id, store_id, submitted_by, status, business_name, document_path, created_at, review_notes"
    )
    .order("created_at", { ascending: false });

  if (applicationsError) {
    console.error(
      "Unable to load vendor applications:",
      applicationsError.message
    );

    throw new Error("Unable to load vendor applications.");
  }

  // 4. Fetch associated stores and applicant profiles.
  const storeIds = [
    ...new Set(
      (applications ?? []).map((application) => application.store_id)
    ),
  ];

  const applicantIds = [
    ...new Set(
      (applications ?? []).map((application) => application.submitted_by)
    ),
  ];

  const [storesResult, profilesResult] = await Promise.all([
    storeIds.length
      ? supabase.rpc("get_admin_vendor_store_details", {
          p_store_ids: storeIds,
        })
      : Promise.resolve({ data: [], error: null }),

    applicantIds.length
      ? supabase
          .from("profiles")
          .select("id, full_name, phone")
          .in("id", applicantIds)
      : Promise.resolve({ data: [], error: null }),
  ]);

  if (storesResult.error || profilesResult.error) {
    console.error(
      "Unable to load vendor details:",
      storesResult.error?.message,
      profilesResult.error?.message
    );

    throw new Error("Unable to load vendor details.");
  }

  const storesById = new Map<string, AdminVendorStoreDetails>(
    ((storesResult.data ?? []) as AdminVendorStoreDetails[]).map((store) => [
      store.id,
      store,
    ])
  );

  const profilesById = new Map(
    (profilesResult.data ?? []).map((profile) => [profile.id, profile])
  );

  const pendingCount = (applications ?? []).filter(
    (application) => application.status === "pending"
  ).length;

  return (
    <main className="min-h-screen bg-[#080B12] px-4 py-8 text-[#F5F1E8] sm:px-6 lg:px-10">
      <div className="mx-auto max-w-6xl">
        <header className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <Link
              href="/admin/dashboard"
              className="mb-3 inline-flex text-sm text-[#D4AF37] transition hover:text-[#E5C76B]"
            >
              ← Back to admin dashboard
            </Link>

            <h1 className="text-3xl font-bold tracking-tight">
              Vendor applications
            </h1>

            <p className="mt-2 text-sm text-[#A8A29A]">
              Review business details and approve or reject vendor
              verification applications.
            </p>
          </div>

          <div className="rounded-xl border border-[#D4AF37]/20 bg-[#D4AF37]/5 px-5 py-4">
            <p className="text-sm text-[#A8A29A]">
              Awaiting review
            </p>
            <p className="mt-1 text-2xl font-bold text-[#E5C76B]">
              {pendingCount}
            </p>
          </div>
        </header>

        {!applications?.length ? (
          <section className="rounded-2xl border border-white/10 bg-[#111722] px-6 py-16 text-center">
            <h2 className="text-lg font-semibold">
              No vendor applications yet
            </h2>
            <p className="mt-2 text-sm text-[#A8A29A]">
              Vendor verification submissions will appear here.
            </p>
          </section>
        ) : (
          <section className="space-y-5">
            {applications.map((application) => {
              const store = storesById.get(application.store_id);
              const applicant = profilesById.get(
                application.submitted_by
              );

              const isPending = application.status === "pending";

              return (
                <article
                  key={application.id}
                  className="rounded-2xl border border-white/10 bg-[#111722] p-5 sm:p-7"
                >
                  <div className="flex flex-col gap-4 border-b border-white/10 pb-5 sm:flex-row sm:items-start sm:justify-between">
                    <div>
                      <h2 className="text-xl font-semibold">
                        {application.business_name ||
                          store?.name ||
                          "Unnamed business"}
                      </h2>

                      <p className="mt-1 text-sm text-[#A8A29A]">
                        {applicant?.full_name ||
                          "Applicant name unavailable"}
                      </p>

                      <p className="mt-1 break-all text-xs text-[#777F8D]">
                        Application ID: {application.id}
                      </p>
                    </div>

                    <span
                      className={`inline-flex w-fit rounded-full border px-3 py-1 text-xs font-semibold capitalize ${
                        isPending
                          ? "border-amber-400/30 bg-amber-400/10 text-amber-300"
                          : application.status === "approved"
                            ? "border-emerald-400/30 bg-emerald-400/10 text-emerald-300"
                            : application.status === "rejected"
                              ? "border-red-400/30 bg-red-400/10 text-red-300"
                              : "border-white/15 bg-white/5 text-[#A8A29A]"
                      }`}
                    >
                      {application.status}
                    </span>
                  </div>

                  <div className="grid gap-5 py-5 sm:grid-cols-2">
                    <div>
                      <p className="text-xs uppercase tracking-wider text-[#777F8D]">
                        Store
                      </p>
                      <p className="mt-1 font-medium">
                        {store?.name || "Store unavailable"}
                      </p>
                      {store?.slug && (
                        <p className="mt-1 text-sm text-[#A8A29A]">
                          @{store.slug}
                        </p>
                      )}
                    </div>

                    <div>
                      <p className="text-xs uppercase tracking-wider text-[#777F8D]">
                        Applicant contact
                      </p>
                      <p className="mt-1 text-sm">
                        {applicant?.phone ||
                          store?.phone ||
                          "No phone number provided"}
                      </p>
                      {store?.address && (
                        <p className="mt-1 text-sm text-[#A8A29A]">
                          {store.address}
                        </p>
                      )}
                    </div>

                    <div>
                      <p className="text-xs uppercase tracking-wider text-[#777F8D]">
                        Submitted
                      </p>
                      <p className="mt-1 text-sm">
                        {new Date(
                          application.created_at
                        ).toLocaleString()}
                      </p>
                    </div>

                    <div>
                      <p className="text-xs uppercase tracking-wider text-[#777F8D]">
                        Verification document
                      </p>

                      {application.document_path ? (
                        <p className="mt-1 break-all text-sm text-[#E5C76B]">
                          {application.document_path}
                        </p>
                      ) : (
                        <p className="mt-1 text-sm text-[#A8A29A]">
                          No document path provided
                        </p>
                      )}
                    </div>
                  </div>

                  {application.review_notes && (
                    <div className="mb-5 rounded-xl border border-white/10 bg-[#080B12] p-4">
                      <p className="text-xs uppercase tracking-wider text-[#777F8D]">
                        Previous review notes
                      </p>
                      <p className="mt-2 whitespace-pre-wrap text-sm text-[#A8A29A]">
                        {application.review_notes}
                      </p>
                    </div>
                  )}

                  {isPending ? (
                    <div className="border-t border-white/10 pt-5">
                      <VendorReviewForm
                        applicationId={application.id}
                      />
                    </div>
                  ) : (
                    <p className="border-t border-white/10 pt-4 text-sm text-[#A8A29A]">
                      This application has already been reviewed.
                    </p>
                  )}
                </article>
              );
            })}
          </section>
        )}
      </div>
    </main>
  );
}
