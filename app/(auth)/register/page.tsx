
"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { User, ShoppingCart } from "lucide-react";

type AccountType = "customer" | "vendor";

export default function RegisterPage() {
  const [selectedRole, setSelectedRole] = useState<AccountType | null>(null);
  const router = useRouter();

  function handleContinue() {
    if (!selectedRole) return;

    if (selectedRole === "customer") {
      router.push("/signup?role=customer");
    } else {
      router.push("/signup?role=vendor");
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center px-4 py-8">
      <div className="w-full max-w-2xl">
        {/* Header */}
        <div className="mb-2 text-center">
          <Link
            href="/"
            className="mb-2 inline-block text-2xl font-bold tracking-tight text-[#E5C76B]"
          >
            Verivo
          </Link>

          <h1 className="text-3xl font-bold">
            Join Verivo
          </h1>

          <p className="mt-3 text-sm text-[#A8A29A]">
            Choose how you want to use Verivo to get started.
          </p>
        </div>

        {/* Account type selection */}
        <div className="grid gap-5 sm:grid-cols-2">
          {/* Customer Card */}
          <button
            type="button"
            onClick={() => setSelectedRole("customer")}
            aria-pressed={selectedRole === "customer"}
            className={`rounded-2xl border p-6 text-left transition duration-200 hover:-translate-y-1 hover:shadow-md ${
              selectedRole === "customer"
                ? "border-[#292621] ring-2 ring-[#E2E8F0]"
                : "border-[#E2E8F0] hover:border-[#292621]"
            }`}
          >
            <div className="mb-5 flex items-center justify-between">
              <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-[#D4AF37] text-2xl">
                <User />
              </div>

              <span
                className={`flex h-6 w-6 items-center justify-center rounded-full border text-sm ${
                  selectedRole === "customer"
                    ? "border-[#292621] bg-[#292621] text-white"
                    : "border-[#E2E8F0] text-transparent"
                }`}
              >
                ✓
              </span>
            </div>

            <h2 className="text-lg font-semibold">
              I&apos;m a customer
            </h2>

            <p className="mt-2 text-sm leading-6 text-[#F5F1E8]">
              Discover products from verified vendors, shop with confidence,
              and track your orders from one place.
            </p>

            <p className="mt-5 text-sm font-semibold text-[#D4AF37]">
              Shop on Verivo →
            </p>
          </button>

          {/* Vendor Card */}
          <button
            type="button"
            onClick={() => setSelectedRole("vendor")}
            aria-pressed={selectedRole === "vendor"}
            className={`rounded-2xl border p-6 text-left transition duration-200 hover:-translate-y-1 hover:shadow-md ${
              selectedRole === "vendor"
                ? "border-[#292621] ring-2 ring-[#E2E8F0]"
                : "border-[#E2E8F0] hover:border-[#292621]"
            }`}
          >
            <div className="mb-5 flex items-center justify-between">
              <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-[#D4AF37] text-2xl">
                <ShoppingCart />
              </div>

              <span
                className={`flex h-6 w-6 items-center justify-center rounded-full border text-sm ${
                  selectedRole === "vendor"
                    ? "border-[#292621] bg-[#292621] text-white"
                    : "border-[#E2E8F0] text-transparent"
                }`}
              >
                ✓
              </span>
            </div>

            <h2 className="text-lg font-semibold">
              I&apos;m a vendor
            </h2>

            <p className="mt-2 text-sm leading-6 text-[#F5F1E8]">
              Bring your business online, list your products, reach customers,
              and grow your sales through Verivo.
            </p>

            <p className="mt-5 text-sm font-semibold text-[#E5C76B]">
              Start selling →
            </p>
          </button>
        </div>

        {/* Continue */}
        <button
          type="button"
          onClick={handleContinue}
          disabled={!selectedRole}
          className="mt-7 w-full rounded-lg bg-[#D4AF37] px-4 py-3.5 text-sm font-semibold text-white transition hover:bg-[#B8962E] focus:outline-none focus:ring-2 focus:ring-[#4F46E5] focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
        >
          Continue
        </button>

        {/* Login link */}
        <p className="mt-6 text-center text-sm text-[#D4AF37]">
          Already have an account?{" "}
          <Link
            href="/login"
            className="font-semibold text-[#E5C76B5] transition hover:text-[#B8962E]"
          >
            Sign in
          </Link>
        </p>
      </div>
    </main>
  );
}