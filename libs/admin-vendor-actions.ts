
"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { createClient } from "@/libs/supabase/server";

export type ReviewState = {
  error?: string;
  success?: string;
};

export async function reviewVendorApplication(
  _previousState: ReviewState,
  formData: FormData
): Promise<ReviewState> {
  const applicationId = String(
    formData.get("applicationId") ?? ""
  ).trim();

  const decision = String(
    formData.get("decision") ?? ""
  ).trim();

  const reviewNotes = String(
    formData.get("reviewNotes") ?? ""
  ).trim();

  if (!applicationId) {
    return { error: "Application ID is missing." };
  }

  if (!["approved", "rejected"].includes(decision)) {
    return { error: "Choose a valid review decision." };
  }

  if (decision === "rejected" && !reviewNotes) {
    return {
      error: "Please explain why this application is being rejected.",
    };
  }

  if (reviewNotes.length > 2000) {
    return {
      error: "Review notes must be 2,000 characters or fewer.",
    };
  }

  const cookieStore = await cookies();
  const supabase = createClient(cookieStore);

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return {
      error: "Your session has expired. Please sign in again.",
    };
  }

  const { data: role, error: roleError } = await supabase
    .from("user_roles")
    .select("role")
    .eq("user_id", user.id)
    .maybeSingle();

  if (roleError || role?.role !== "admin") {
    return {
      error: "You are not authorized to review applications.",
    };
  }

  const { error } = await supabase.rpc(
    "review_vendor_verification",
    {
      p_verification_id: applicationId,
      p_decision: decision,
      p_review_notes: reviewNotes || null,
    }
  );

  if (error) {
    console.error("Vendor review failed:", error.message);

    return {
      error: error.message.includes("Only pending applications")
        ? "This application has already been reviewed."
        : "The review could not be completed. Check the application status and try again.",
    };
  }

  revalidatePath("/admin/vendors");
  revalidatePath("/vendor/dashboard");
  revalidatePath("/vendor/verification");

  return {
    success:
      decision === "approved"
        ? "Vendor approved successfully."
        : "Vendor application rejected successfully.",
  };
}
