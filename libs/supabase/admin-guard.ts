
import "server-only";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/libs/supabase/server";

export async function requireAdmin() {
  // Get the current request's cookies.
  const cookieStore = await cookies();

  // Your server client requires cookieStore.
  const supabase = createClient(cookieStore);

  // Verify the authenticated user with Supabase.
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    redirect("/login");
  }

  // Check the user's actual database role.
  const { data: roleRecord, error: roleError } = await supabase
    .from("user_roles")
    .select("role")
    .eq("user_id", user.id)
    .maybeSingle();

  if (roleError || roleRecord?.role !== "admin") {
    redirect("/unauthorized");
  }

  return { user, supabase };
}
