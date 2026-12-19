"use server";

import { randomUUID } from "crypto";
import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { createClient } from "@/libs/supabase/server";
import {
  validateVerificationFile,
  hasValidVerificationFileSignature,
} from "@/libs/vendor-verification-validation";

export type VerificationFormState = {
  error?: string;
  success?: string;
};

const STORAGE_PATH_PATTERN =
  /^([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})\/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})\/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})\.(pdf|jpg|png)$/i;

export async function submitVendorVerification(
  _previousState: VerificationFormState,
  formData: FormData
): Promise<VerificationFormState> {
  const businessName = String(formData.get("businessName") ?? "").trim();
  const documentPath = String(formData.get("documentPath") ?? "");

  if (businessName.length < 2 || businessName.length > 150) {
    return { error: "Business name must be between 2 and 150 characters." };
  }

  const pathMatch = STORAGE_PATH_PATTERN.exec(documentPath);
  if (!pathMatch) {
    return { error: "Upload a valid verification document before submitting." };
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

  const [, pathUserId, pathStoreId, , extension] = pathMatch;
  if (pathUserId !== user.id) {
    return { error: "The uploaded document does not belong to your account." };
  }

  const { data: role, error: roleError } = await supabase
    .from("user_roles")
    .select("role")
    .eq("user_id", user.id)
    .maybeSingle();

  if (roleError || role?.role !== "customer") {
    return { error: "Only customer accounts awaiting vendor approval can submit verification." };
  }

  const { data: store, error: storeError } = await supabase.rpc("get_my_store_summary");

  if (storeError || !store || store.id !== pathStoreId) {
    return { error: "Complete your store onboarding first, then upload the document again." };
  }

  if (store.status !== "pending") {
    return { error: "Only a pending store can submit a vendor verification application." };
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

  const { data: document, error: downloadError } = await supabase.storage
    .from("vendor-documents")
    .download(documentPath);

  if (downloadError || !document) {
    return { error: "We couldn't verify the uploaded document. Please upload it again." };
  }

  const validation = validateVerificationFile({
    size: document.size,
    type: document.type,
  });
  const bytes = new Uint8Array(await document.arrayBuffer());

  if (
    !validation.valid ||
    validation.extension !== extension ||
    !hasValidVerificationFileSignature(bytes, document.type)
  ) {
    await supabase.storage.from("vendor-documents").remove([documentPath]);
    return { error: "The uploaded file is invalid. Please upload a genuine PDF, JPEG, or PNG document." };
  }

  const { error: insertError } = await supabase
    .from("vendor_verifications")
    .insert({
      store_id: store.id,
      submitted_by: user.id,
      status: "pending",
      business_name: businessName,
      document_path: documentPath,
    });

  if (insertError) {
    await supabase.storage.from("vendor-documents").remove([documentPath]);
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
