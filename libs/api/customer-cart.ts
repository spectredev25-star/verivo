import "server-only";

import { cookies } from "next/headers";
import { createClient } from "@/libs/supabase/server";

export async function getCustomerCartContext() {
  const cookieStore = await cookies();
  const supabase = createClient(cookieStore);
  const { data: { user }, error: authError } = await supabase.auth.getUser();

  if (authError || !user) {
    return { ok: false as const, status: 401, supabase };
  }

  const { data: roleRecord, error: roleError } = await supabase
    .from("user_roles")
    .select("role")
    .eq("user_id", user.id)
    .maybeSingle();

  if (roleError || roleRecord?.role !== "customer") {
    return { ok: false as const, status: 403, supabase };
  }

  return { ok: true as const, supabase, user };
}

export function isSameOriginMutation(request: Request): boolean {
  const origin = request.headers.get("origin");
  const fetchSite = request.headers.get("sec-fetch-site");

  if (!origin || origin !== new URL(request.url).origin) return false;
  if (fetchSite === "cross-site") return false;
  return true;
}
