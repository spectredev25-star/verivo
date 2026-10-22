
"use client";

import { useActionState } from "react";
import {
  reviewVendorApplication,
  type ReviewState,
} from "@/libs/admin-vendor-actions";

const initialState: ReviewState = {};

type Props = {
  applicationId: string;
};

export default function VendorReviewForm({
  applicationId,
}: Props) {
  const [state, formAction, pending] = useActionState(
    reviewVendorApplication,
    initialState
  );

  return (
    <form action={formAction} className="space-y-4">
      <input
        type="hidden"
        name="applicationId"
        value={applicationId}
      />

      <div>
        <label
          htmlFor={`notes-${applicationId}`}
          className="mb-2 block text-sm text-[#A8A29A]"
        >
          Review notes
        </label>

        <textarea
          id={`notes-${applicationId}`}
          name="reviewNotes"
          maxLength={2000}
          rows={3}
          placeholder="Explain your decision to the vendor..."
          className="w-full rounded-xl border border-white/10 bg-[#080B12] p-3 text-sm text-[#F5F1E8] outline-none placeholder:text-[#77736D] focus:border-[#D4AF37]"
        />
      </div>

      {state.error && (
        <div
          role="alert"
          className="rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-300"
        >
          {state.error}
        </div>
      )}

      {state.success && (
        <div
          role="status"
          className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-3 text-sm text-emerald-300"
        >
          {state.success}
        </div>
      )}

      <div className="flex flex-wrap gap-3">
        <button
          type="submit"
          name="decision"
          value="approved"
          disabled={pending}
          className="rounded-lg bg-[#D4AF37] px-4 py-2 text-sm font-semibold text-[#080B12] transition hover:bg-[#E5C76B] disabled:cursor-not-allowed disabled:opacity-50"
        >
          {pending ? "Processing..." : "Approve vendor"}
        </button>

        <button
          type="submit"
          name="decision"
          value="rejected"
          disabled={pending}
          className="rounded-lg border border-red-500/40 px-4 py-2 text-sm font-medium text-red-300 transition hover:bg-red-500/10 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {pending ? "Processing..." : "Reject application"}
        </button>
      </div>
    </form>
  );
}
