"use client";

export default function ProductsError({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="min-h-[60vh] bg-[#0b1120] px-4 py-20 text-center text-[#F5F1E8]">
      <div className="mx-auto max-w-md rounded-3xl border border-white/10 bg-[#111827] p-8">
        <h2 className="text-xl font-semibold">We couldn’t load this catalogue page</h2>
        <p className="mt-3 text-sm leading-6 text-[#A8A29A]">
          Your account and marketplace data are unchanged. Please try again.
        </p>
        <button onClick={reset} className="mt-6 rounded-full bg-[#D4AF37] px-5 py-3 text-sm font-semibold text-[#0b1120]">
          Try again
        </button>
      </div>
    </main>
  );
}
