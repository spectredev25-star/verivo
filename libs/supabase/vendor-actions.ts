
"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/libs/supabase/server";

export type VendorOnboardingState = {
  error?: string;
};

function slugify(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80)
    .replace(/-+$/g, "");
}

export async function createVendorStore(
  _previousState: VendorOnboardingState,
  formData: FormData,
): Promise<VendorOnboardingState> {
  const storeName = String(formData.get("storeName") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim();
  const phone = String(formData.get("phone") ?? "").trim();
  const address = String(formData.get("address") ?? "").trim();

  if (storeName.length < 2 || storeName.length > 100) {
    return { error: "Store name must be between 2 and 100 characters." };
  }

  if (description.length > 2000) {
    return { error: "Description must be 2,000 characters or fewer." };
  }

  if (phone.length > 30 || address.length > 250) {
    return { error: "Please check your phone number and address lengths." };
  }

  const baseSlug = slugify(storeName);

  if (!baseSlug) {
    return { error: "Please enter a valid store name." };
  }

  const cookieStore = await cookies();
  const supabase = createClient(cookieStore);

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    redirect("/login");
  }

  const { data: roleRecord, error: roleError } = await supabase
    .from("user_roles")
    .select("role")
    .eq("user_id", user.id)
    .maybeSingle();

  if (roleError || roleRecord?.role !== "customer") {
    redirect("/unauthorized");
  }

  const { data: existingStore, error: existingError } = await supabase
    .from("stores")
    .select("id")
    .eq("owner_id", user.id)
    .maybeSingle();

  if (existingError) {
    return { error: "We couldn't check your store. Please try again." };
  }

  if (existingStore) {
    redirect("/vendor/verification");
  }

  // Add a short user-specific suffix to make the URL more likely to be unique.
  const slug = `${baseSlug}-${user.id.replace(/-/g, "").slice(0, 6)}`;

  const { error: insertError } = await supabase.from("stores").insert({
    owner_id: user.id,
    name: storeName,
    slug,
    description: description || null,
    phone: phone || null,
    address: address || null,
    status: "pending",
  });

  if (insertError) {
    console.error("Vendor store creation failed:", insertError.code);

    if (insertError.code === "23505") {
      return {
        error: "A store already exists for your account, or that URL is taken. Refresh the page and try again.",
      };
    }

    if (insertError.code === "42501") {
      return {
        error: "Your account cannot create a store. Confirm that your customer role and store application policies are configured correctly.",
      };
    }

    return {
      error: "We couldn't create your store. Please try again.",
    };
  }

  redirect("/vendor/verification");
}
