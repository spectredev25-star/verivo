import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/libs/supabase/server";

export default async function VendorLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const cookieStore = await cookies();
  const supabase = createClient(cookieStore);
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    redirect("/login");
  }

  // This layout intentionally requires authentication, not the vendor role:
  // customer accounts must be able to complete the PRD-approved application
  // and verification flow under /vendor/onboarding and /vendor/verification.
  // Selling routes enforce the vendor role in their own server components and
  // API handlers; database RLS remains the final authorization boundary.
  return <>{children}</>;
}
