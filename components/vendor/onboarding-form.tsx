
"use client";

import { useActionState } from "react";
import {
  createVendorStore,
  type VendorOnboardingState,
} from "@/libs/supabase/vendor-actions";

const initialState: VendorOnboardingState = {};

const inputClass =
  "mt-2 w-full rounded-xl border border-white/10 bg-[#0B0F18] px-4 py-3 text-sm text-[#F5F1E8] outline-none transition placeholder:text-[#6F7480] focus:border-[#D4AF37] focus:ring-1 focus:ring-[#D4AF37]/30";

export default function VendorOnboardingForm() {
  const [state, formAction, isPending] = useActionState(
    createVendorStore,
    initialState,
  );

  return (
    <form action={formAction} className="space-y-6">
      <div className="grid gap-5 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label
            htmlFor="storeName"
            className="text-sm font-medium text-[#F5F1E8]"
          >
            Store name <span className="text-[#D4AF37]">*</span>
          </label>
          <input
            id="storeName"
            name="storeName"
            type="text"
            minLength={2}
            maxLength={100}
            placeholder="e.g. The Everyday Store"
            autoComplete="organization"
            required
            className={inputClass}
          />
          <p className="mt-2 text-xs text-[#858A95]">
            Choose a name customers will recognize.
          </p>
        </div>

        <div className="sm:col-span-2">
          <label
            htmlFor="description"
            className="text-sm font-medium text-[#F5F1E8]"
          >
            About your store
          </label>
          <textarea
            id="description"
            name="description"
            rows={4}
            maxLength={2000}
            placeholder="Tell customers what you sell and what makes your store special."
            className={`${inputClass} resize-y`}
          />
        </div>

        <div>
          <label
            htmlFor="phone"
            className="text-sm font-medium text-[#F5F1E8]"
          >
            Business phone
          </label>
          <input
            id="phone"
            name="phone"
            type="tel"
            maxLength={30}
            autoComplete="tel"
            placeholder="+234 800 000 0000"
            className={inputClass}
          />
        </div>

        <div>
          <label
            htmlFor="address"
            className="text-sm font-medium text-[#F5F1E8]"
          >
            Business location
          </label>
          <input
            id="address"
            name="address"
            type="text"
            maxLength={250}
            autoComplete="street-address"
            placeholder="e.g. Ikeja, Lagos"
            className={inputClass}
          />
        </div>
      </div>

      {state.error && (
        <div
          role="alert"
          className="rounded-xl border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm text-red-300"
        >
          {state.error}
        </div>
      )}

      <div className="rounded-xl border border-[#D4AF37]/20 bg-[#D4AF37]/5 p-4">
        <p className="text-sm font-medium text-[#E5C76B]">
          Your store starts in review
        </p>
        <p className="mt-1 text-sm leading-6 text-[#A8A29A]">
          Once you create your store, it will be marked as pending while
          verification is completed. Store approval is handled separately.
        </p>
      </div>

      <button
        type="submit"
        disabled={isPending}
        className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#D4AF37] px-5 py-3.5 text-sm font-semibold text-[#080B12] transition hover:bg-[#E5C76B] disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
      >
        {isPending ? "Creating your store..." : "Create my store"}
        {!isPending && <span aria-hidden="true">→</span>}
      </button>
    </form>
  );
}
