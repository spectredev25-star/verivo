import type { ReactNode } from "react";
import { requireRole } from "@/libs/supabase/role-guard";
import CustomerShell from "@/components/customer/customer-shell";

export default async function CustomerLayout({
  children,
}: {
  children: ReactNode;
}) {
  await requireRole("customer");

  return <CustomerShell>{children}</CustomerShell>;
}