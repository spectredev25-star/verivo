
"use client";

import { useActionState } from "react";
import {
  submitVendorVerification,
  type VerificationFormState,
} from "@/libs/vendor-verification-actions";

const initialState: VerificationFormState = {};

export default function VendorVerificationForm() {
  const [state, formAction, pending] = useActionState(
    submitVendorVerification,
    initialState
  );

  return (
    <form
      action={formAction}
      className="space-y-6 rounded-2xl border border-white/10 bg-[#0B0F18] p-6"
    >
      <div>
        <label
          htmlFor="businessName"
          className="mb-2 block text-sm font-medium text-[#F5F1E8]"
        >
          Business name
        </label>
        <input
          id="businessName"
          name="businessName"
          type="text"
          required
          minLength={2}
          maxLength={150}
          autoComplete="organization"
          placeholder="Enter your registered or trading name"
          className="w-full rounded-xl border border-white/10 bg-[#080B12] px-4 py-3 text-white outline-none focus:border-[#D4AF37]"
        />
      </div>

      <div>
        <label
          htmlFor="document"
          className="mb-2 block text-sm font-medium text-[#F5F1E8]"
        >
          Supporting evidence
        </label>
        <p className="mb-3 text-sm text-white/60">
          Upload a business document or clear image that helps our team
          verify your business. PDF, JPEG, PNG, or WebP; maximum 5 MB.
        </p>
        <input
          id="document"
          name="document"
          type="file"
          required
          accept=".pdf,.jpg,.jpeg,.png,.webp,application/pdf,image/jpeg,image/png,image/webp"
          className="block w-full text-sm text-white/70 file:mr-4 file:rounded-lg file:border-0 file:bg-[#D4AF37] file:px-4 file:py-2 file:font-semibold file:text-black hover:file:bg-[#E5C76B]"
        />
      </div>

      {state.error && (
        <p role="alert" className="text-sm text-red-400">
          {state.error}
        </p>
      )}

      {state.success && (
        <p role="status" className="text-sm text-emerald-400">
          {state.success}
        </p>
      )}

      <button
        type="submit"
        disabled={pending}
        className="w-full rounded-xl bg-[#D4AF37] px-5 py-3 font-semibold text-black transition hover:bg-[#E5C76B] disabled:cursor-not-allowed disabled:opacity-50"
      >
        {pending ? "Submitting application..." : "Submit for verification"}
      </button>

      <p className="text-xs leading-5 text-white/50">
        Your document is stored privately and is only available to
        authorized reviewers. Do not upload payment card details or
        unrelated personal documents.
      </p>
    </form>
  );
}
