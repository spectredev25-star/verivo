
import { requireAdmin } from "@/libs/supabase/admin-guard";
import AdminDashboardClient from "./AdminDashboardClient";

export default async function AdminDashboardPage() {
  await requireAdmin();

  return <AdminDashboardClient />;
}
