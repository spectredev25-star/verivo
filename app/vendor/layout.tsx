import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import VendorDashboardNavigation from "@/components/vendor/vendor-dashboard-navigation";
import { createClient } from "@/libs/supabase/server";

export default async function VendorLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  // Customer applicants must be able to reach store onboarding and verification.
  // Approved vendor dashboard navigation is shown only to authoritative vendor-role users.
  const cookieStore = await cookies();
  const supabase = createClient(cookieStore);
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) redirect("/login");

  const { data: roleRecord } = await supabase
    .from("user_roles")
    .select("role")
    .eq("user_id", user.id)
    .maybeSingle();

  const isVendor = roleRecord?.role === "vendor";

  return (
    <div className="min-h-screen bg-[#080B12] text-[#F5F1E8]">
      {isVendor && <VendorDashboardNavigation />}
      <div className={isVendor ? "min-h-screen lg:pl-[260px]" : "min-h-screen"}>
        {children}
      </div>
    </div>
  );
}
