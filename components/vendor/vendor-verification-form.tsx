"use client";

import { useActionState, useState } from "react";
import {
  submitVendorVerification,
  type VerificationFormState,
} from "@/libs/vendor-verification-actions";
import { createClient } from "@/libs/supabase/client";
import {
  validateVerificationFile,
  hasValidVerificationFileSignature,
} from "@/libs/vendor-verification-validation";

const initialState: VerificationFormState = {};

export default function VendorVerificationForm() {
  const [state, formAction, isPending] = useActionState(
    submitVendorVerification,
    initialState
  );
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setUploadError(null);
    setUploading(true);

    try {
      const form = event.currentTarget;
      const formData = new FormData(form);
      const businessName = String(formData.get("businessName") ?? "").trim();
      const file = formData.get("document");

      if (businessName.length < 2 || businessName.length > 150) {
        setUploadError("Business name must be between 2 and 150 characters.");
        return;
      }
      if (!(file instanceof File)) {
        setUploadError("Please select a supporting document or image.");
        return;
      }

      const validation = validateVerificationFile(file);
      if (!validation.valid) {
        setUploadError(validation.error);
        return;
      }
      const bytes = new Uint8Array(await file.arrayBuffer());
      if (!hasValidVerificationFileSignature(bytes, file.type)) {
        setUploadError("The file content does not match its selected format.");
        return;
      }

      const supabase = createClient();
      const { data: { user }, error: authError } = await supabase.auth.getUser();
      if (authError || !user) {
        setUploadError("Your session has expired. Please sign in again.");
        return;
      }

      const { data: store, error: storeError } = await supabase.rpc("get_my_store_summary");
      if (storeError || !store || store.status !== "pending") {
        setUploadError("Complete your pending store onboarding before submitting verification.");
        return;
      }

      const path = `${user.id}/${store.id}/${crypto.randomUUID()}.${validation.extension}`;
      const { error: uploadError } = await supabase.storage
        .from("vendor-documents")
        .upload(path, file, {
          contentType: file.type,
          upsert: false,
        });

      if (uploadError) {
        setUploadError("Document upload failed. Please try again.");
        return;
      }

      const submission = new FormData();
      submission.set("businessName", businessName);
      submission.set("documentPath", path);
      formAction(submission);
    } catch {
      setUploadError("We couldn't upload your document. Check your connection and try again.");
    } finally {
      setUploading(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-6 rounded-2xl border border-white/10 bg-[#111722] p-6"
    >
      <div>
        <label htmlFor="businessName" className="mb-2 block text-sm font-medium text-[#F5F1E8]">
          Registered or business name
        </label>
        <input
          id="businessName"
          name="businessName"
          type="text"
          required
          minLength={2}
          maxLength={150}
          placeholder="Enter your business name"
          className="w-full rounded-xl border border-white/10 bg-[#080B12] px-4 py-3 text-sm text-white outline-none focus:border-[#D4AF37]"
        />
      </div>

      <div>
        <label htmlFor="document" className="mb-2 block text-sm font-medium text-[#F5F1E8]">
          Verification document
        </label>
        <p className="mb-3 text-sm text-white/50">
          Select a supporting business document or image. Accepted formats: PDF, JPG, PNG. Maximum size: 5 MB.
        </p>
        <input
          id="document"
          name="document"
          type="file"
          accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
          required
          className="block w-full cursor-pointer rounded-xl border border-white/10 bg-[#080B12] p-3 text-sm text-white file:mr-4 file:rounded-lg file:border-0 file:bg-[#D4AF37] file:px-4 file:py-2 file:font-medium file:text-black"
        />
      </div>

      {(uploadError || state.error) && (
        <p role="alert" className="rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-300">
          {uploadError || state.error}
        </p>
      )}
      {state.success && (
        <p role="status" className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-3 text-sm text-emerald-300">
          {state.success}
        </p>
      )}

      <button
        type="submit"
        disabled={uploading || isPending}
        className="w-full rounded-xl bg-[#D4AF37] px-5 py-3 font-semibold text-black transition hover:bg-[#E5C76B] disabled:cursor-not-allowed disabled:opacity-50"
      >
        {uploading ? "Uploading document..." : isPending ? "Submitting application..." : "Submit for verification"}
      </button>
    </form>
  );
}
