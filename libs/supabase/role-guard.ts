
import "server-only";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/libs/supabase/server";

export type AppRole = "customer" | "vendor" | "admin";

const dashboardRoutes: Record<AppRole, string> = {
  customer: "/customer/dashboard",
  vendor: "/vendor/dashboard",
  admin: "/admin/dashboard",
};

export async function requireRole(requiredRole: AppRole) {
  const cookieStore = await cookies();
  const supabase = createClient(cookieStore);

  // Verify the authenticated user on the server.
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    redirect("/login");
  }

  // Read the authoritative role from Supabase.
  const { data: roleRecord, error: roleError } = await supabase
    .from("user_roles")
    .select("role")
    .eq("user_id", user.id)
    .maybeSingle();

  if (roleError || !roleRecord) {
    redirect("/unauthorized");
  }

  const role = roleRecord.role;

if (
  role !== "customer" &&
  role !== "vendor" &&
  role !== "admin"
) {
  redirect("/unauthorized");
}

const actualRole: AppRole = role;

  if (
    !Object.prototype.hasOwnProperty.call(
      dashboardRoutes,
      actualRole,
    )
  ) {
    redirect("/unauthorized");
  }

  // Never render a dashboard for the wrong role.
  if (actualRole !== requiredRole) {
    redirect(dashboardRoutes[actualRole]);
  }

  return { user, supabase, role: actualRole };
}
