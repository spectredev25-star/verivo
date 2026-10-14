
"use server";

import { randomUUID } from "crypto";
import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { createClient } from "@/libs/supabase/server";

export type VerificationFormState = {
  error?: string;
  success?: string;
};

const MAX_FILE_SIZE = 5 * 1024 * 1024;

const ALLOWED_TYPES: Record<string, string> = {
  "application/pdf": "pdf",
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

export async function submitVendorVerification(
  _previousState: VerificationFormState,
  formData: FormData
): Promise<VerificationFormState> {
  const businessName = String(
    formData.get("businessName") ?? ""
  ).trim();

  const file = formData.get("document");

  if (businessName.length < 2 || businessName.length > 150) {
    return { error: "Business name must be between 2 and 150 characters." };
  }

  if (!(file instanceof File) || file.size === 0) {
    return { error: "Please upload a supporting document or image." };
  }

  if (file.size > MAX_FILE_SIZE) {
    return { error: "The file must be 5 MB or smaller." };
  }

  const extension = ALLOWED_TYPES[file.type];

  if (!extension) {
    return { error: "Upload a PDF, JPEG, PNG, or WebP file." };
  }

  const cookieStore = await cookies();
  const supabase = createClient(cookieStore);

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return { error: "Your session has expired. Please sign in again." };
  }

  const { data: role, error: roleError } = await supabase
    .from("user_roles")
    .select("role")
    .eq("user_id", user.id)
    .maybeSingle();

  if (roleError || role?.role !== "vendor") {
    return { error: "Only vendor accounts can submit verification." };
  }

  const { data: store, error: storeError } = await supabase
    .from("stores")
    .select("id, status")
    .eq("owner_id", user.id)
    .maybeSingle();

  if (storeError || !store) {
    return { error: "Complete your store onboarding first." };
  }

  if (store.status === "suspended") {
    return { error: "This store is suspended. Contact Verivo support." };
  }

  const { data: latest, error: latestError } = await supabase
    .from("vendor_verifications")
    .select("status")
    .eq("store_id", store.id)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (latestError) {
    return { error: "Unable to check your application status. Try again." };
  }

  if (latest?.status === "pending") {
    return { error: "Your application is already awaiting review." };
  }

  if (latest?.status === "approved" && store.status === "active") {
    return { error: "Your store is already verified." };
  }

  const path = `${user.id}/${store.id}/${randomUUID()}.${extension}`;

  const { error: uploadError } = await supabase.storage
    .from("vendor-documents")
    .upload(path, file, {
      contentType: file.type,
      upsert: false,
    });

  if (uploadError) {
    return {
      error: "Document upload failed. Please try again.",
    };
  }

  const { error: insertError } = await supabase
    .from("vendor_verifications")
    .insert({
      store_id: store.id,
      submitted_by: user.id,
      status: "pending",
      business_name: businessName,
      document_path: path,
    });

  if (insertError) {
    // The uploaded file may remain in private storage if the insert fails.
    // Do not expose database details to the browser.
    return {
      error: "We couldn't submit your application. Please try again.",
    };
  }

  revalidatePath("/vendor/verification");
  revalidatePath("/vendor/dashboard");

  return {
    success: "Your verification application has been submitted for review.",
  };
}
