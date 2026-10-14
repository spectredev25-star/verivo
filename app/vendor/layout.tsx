
import { requireRole } from "@/libs/supabase/role-guard";

export default async function VendorLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  await requireRole("vendor");

  return <>{children}</>;
}
