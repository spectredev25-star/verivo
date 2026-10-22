
"use client";

import { useActionState } from "react";
import {
  CheckCircle2,
  LoaderCircle,
  XCircle,
} from "lucide-react";
import { reviewVendorApplication, type ReviewResult } from "@/libs/admin-vendor-actions";

const initialState: ReviewResult = {};

export default function VendorReviewForm({
  applicationId,
}: {
  applicationId: string;
}) {
  const [state, formAction, pending] = useActionState(
    async (
      _previousState: ReviewResult,
      formData: FormData
    ) => reviewVendorApplication(formData),
    initialState
  );

  return (
    <form action={formAction} className="mt-6 space-y-4 border-t border-white/10 pt-5">
      <input
        type="hidden"
        name="applicationId"
        value={applicationId}
      />

      <div>
        <label
          htmlFor={`notes-${applicationId}`}
          className="mb-2 block text-sm font-medium text-white/75"
        >
          Review notes
        </label>

        <textarea
          id={`notes-${applicationId}`}
          name="reviewNotes"
          rows={4}
          maxLength={2000}
          placeholder="Explain your decision or tell the vendor what needs correction..."
          className="w-full resize-y rounded-xl border border-white/10 bg-[#080B12] p-3 text-sm text-[#F5F1E8] outline-none placeholder:text-white/30 focus:border-[#D4AF37] focus:ring-1 focus:ring-[#D4AF37]/30"
        />

        <p className="mt-2 text-xs text-white/40">
          Required when rejecting an application.
        </p>
      </div>

      {state.error && (
        <div
          role="alert"
          className="flex gap-2 rounded-xl border border-red-400/20 bg-red-400/10 p-3 text-sm text-red-300"
        >
          <XCircle className="mt-0.5 h-4 w-4 shrink-0" />
          {state.error}
        </div>
      )}

      {state.success && (
        <div
          role="status"
          className="flex gap-2 rounded-xl border border-emerald-400/20 bg-emerald-400/10 p-3 text-sm text-emerald-300"
        >
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
          {state.success}
        </div>
      )}

      <div className="flex flex-wrap gap-3">
        <button
          type="submit"
          name="decision"
          value="approved"
          disabled={pending}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#D4AF37] px-5 py-3 text-sm font-semibold text-[#080B12] transition hover:bg-[#E5C76B] disabled:cursor-not-allowed disabled:opacity-50"
        >
          {pending ? (
            <LoaderCircle className="h-4 w-4 animate-spin" />
          ) : (
            <CheckCircle2 className="h-4 w-4" />
          )}
          Approve vendor
        </button>

        <button
          type="submit"
          name="decision"
          value="rejected"
          disabled={pending}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-red-400/30 px-5 py-3 text-sm font-semibold text-red-300 transition hover:bg-red-400/10 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <XCircle className="h-4 w-4" />
          Reject application
        </button>
      </div>
    </form>
  );
}
