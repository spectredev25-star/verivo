
"use client";

import { useActionState } from "react";
import {
  submitVendorVerification,
  type VerificationFormState,
} from "@/libs/vendor-verification-actions";

const initialState: VerificationFormState = {};

export default function VendorVerificationForm() {
  const [state, formAction, isPending] = useActionState(
    submitVendorVerification,
    initialState
  );

  return (
    <form
      action={formAction}
      className="space-y-6 rounded-2xl border border-white/10 bg-[#111722] p-6"
    >
      <div>
        <label
          htmlFor="businessName"
          className="mb-2 block text-sm font-medium text-[#F5F1E8]"
        >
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
        <label
          htmlFor="document"
          className="mb-2 block text-sm font-medium text-[#F5F1E8]"
        >
          Verification document
        </label>

        <p className="mb-3 text-sm text-white/50">
          Select a supporting business document or image.
          Accepted formats: PDF, JPG, PNG, WebP. Maximum size: 5 MB.
        </p>

        <input
          id="document"
          name="document"
          type="file"
          accept=".pdf,.jpg,.jpeg,.png,.webp,application/pdf,image/jpeg,image/png,image/webp"
          required
          className="block w-full cursor-pointer rounded-xl border border-white/10 bg-[#080B12] p-3 text-sm text-white file:mr-4 file:rounded-lg file:border-0 file:bg-[#D4AF37] file:px-4 file:py-2 file:font-medium file:text-black"
        />
      </div>

      {state.error && (
        <p
          role="alert"
          className="rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-300"
        >
          {state.error}
        </p>
      )}

      {state.success && (
        <p
          role="status"
          className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-3 text-sm text-emerald-300"
        >
          {state.success}
        </p>
      )}

      <button
        type="submit"
        disabled={isPending}
        className="w-full rounded-xl bg-[#D4AF37] px-5 py-3 font-semibold text-black transition hover:bg-[#E5C76B] disabled:cursor-not-allowed disabled:opacity-50"
      >
        {isPending ? "Submitting application..." : "Submit for verification"}
      </button>
    </form>
  );
}
