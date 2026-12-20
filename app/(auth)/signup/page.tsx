"use client";

import { FormEvent, Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { createClient } from "@/libs/supabase/client";
import { User, ShoppingCart, Eye, EyeOff } from "lucide-react";

type RegistrationIntent = "customer" | "vendor";

function SignupForm() {
  const searchParams = useSearchParams();

  const roleParam = searchParams.get("role");

  // Only customer/vendor are valid public registration intents.
  const registrationIntent: RegistrationIntent =
    roleParam === "vendor" ? "vendor" : "customer";

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function handleSignup(event: FormEvent<HTMLFormElement>) {
    // Create the client on submit, not during render, so the page can be
    // prerendered at build time without Supabase environment variables.
    const supabase = createClient();

    event.preventDefault();

    setLoading(true);
    setError("");
    setSuccess("");

    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        // Return to Verivo after Supabase verifies the confirmation link.
        // The callback only redirects to the fixed internal login route.
        emailRedirectTo: `${window.location.origin}/auth/callback?next=%2Flogin`,
        data: {
          full_name: fullName,

          // This is ONLY registration intent.
          // It is NOT used as the user's authorization role.
          registration_intent: registrationIntent,
        },
      },
    });

    if (error) {
      setError(error.message);
      setLoading(false);
      return;
    }

    setSuccess(
      registrationIntent === "vendor"
        ? "Your customer account has been created. Verify your email, sign in, then choose “Become a vendor” from your customer dashboard to submit your store application. Vendor access is granted only after approval."
        : "Account created successfully! Please check your email to verify your account."
    );

    setLoading(false);

  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#0b1120] px-4 py-8">
      <div className="w-full max-w-md rounded-2xl border border-[#E2E8F0] bg-[#0b1120] p-8 shadow-sm">

        {/* Header */}
        <div className="mb-8 text-center">
          <Link
            href="/"
            className="mb-4 inline-block text-2xl font-bold tracking-tight text-[#E5C76B]"
          >
            Verivo
          </Link>

          <h1 className="text-2xl font-bold text-[#F5F1E8]">
            Create your account
          </h1>

          <p className="mt-2 text-sm text-[#A8A29A]">
            {registrationIntent === "vendor"
              ? "Create your account to start your vendor registration."
              : "Create your account and start shopping with confidence."}
          </p>
        </div>

        {/* Selected registration type */}
        <div className="mb-6 rounded-lg border border-[#E2E8F0] bg-[#141A29] px-4 py-3">
          <p className="text-xs text-[#64748B]">
            Registering as
          </p>

          <p className="mt-1 text-sm font-semibold text-[#E5C76B]">
            {registrationIntent === "vendor"
              ? (<span><User /> Vendor</span>)
              : (<span><ShoppingCart /> Customer</span>)}
          </p>
        </div>

        <form onSubmit={handleSignup} className="space-y-5">

          {/* Full name */}
          <div>
            <label
              htmlFor="fullName"
              className="mb-2 block text-sm font-medium text-[#F5F1E8]"
            >
              Full name
            </label>

            <input
              id="fullName"
              type="text"
              placeholder="John Doe"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              required
              autoComplete="name"
              className="w-full rounded-lg border border-[#E2E8F0] bg-white px-4 py-3 text-sm text-[#0F172A] outline-none transition placeholder:text-[#A8A29A] focus:border-[#B8962E] focus:ring-2 focus:ring-[#B8962E]/15"
            />
          </div>

          {/* Email */}
          <div>
            <label
              htmlFor="email"
              className="mb-2 block text-sm font-medium text-[#F5F1E8]"
            >
              Email address
            </label>

            <input
              id="email"
              type="email"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              autoComplete="email"
              className="w-full rounded-lg border border-[#E2E8F0] bg-white px-4 py-3 text-sm text-[#0F172A] outline-none transition placeholder:text-[#A8A29A] focus:border-[#B8962E] focus:ring-2 focus:ring-[#B8962E]/15"
            />
          </div>

          {/* Password */}
          <div>
            <label
              htmlFor="password"
              className="mb-2 block text-sm font-medium text-[#F5F1E8]"
            >
              Password
            </label>

            <div className="relative">
              <input
                id="password"
                type={showPassword ? "text" : "password"}
                placeholder="Create a password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                minLength={8}
                autoComplete="new-password"
                className="w-full rounded-lg border border-[#E2E8F0] bg-white px-4 py-3 pr-12 text-sm text-[#0F172A] outline-none transition placeholder:text-[#A8A29A] focus:border-[#B8962E] focus:ring-2 focus:ring-[#B8962E]/15"
              />
              <button
                type="button"
                onClick={() => setShowPassword((visible) => !visible)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                aria-pressed={showPassword}
                className="absolute inset-y-0 right-0 flex w-11 items-center justify-center rounded-r-lg text-[#64748B] transition hover:text-[#B8962E] focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#B8962E]"
              >
                {showPassword ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
              </button>
            </div>

            <p className="mt-2 text-xs text-[#64748B]">
              Password must be at least 8 characters.
            </p>
          </div>

          {/* Error */}
          {error && (
            <div
              role="alert"
              className="rounded-lg border border-[#DC2626]/20 bg-[#DC2626]/5 px-4 py-3 text-sm text-[#DC2626]"
            >
              {error}
            </div>
          )}

          {/* Success */}
          {success && (
            <div
              role="status"
              className="rounded-lg border border-[#16A34A]/20 bg-[#16A34A]/5 px-4 py-3 text-sm text-[#16A34A]"
            >
              {success}
            </div>
          )}

          {/* Submit */}
          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-lg bg-[#D4AF37] px-4 py-3.5 text-sm font-semibold text-white transition hover:bg-[#B8962E] focus:outline-none focus:ring-2 focus:ring-[#4F46E5] focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading ? "Creating account..." : "Create account"}
          </button>
        </form>

        {/* Change registration type */}
        <p className="mt-6 text-center text-sm text-[#64748B]">
          Want to register differently?{" "}
          <Link
            href="/register"
            className="font-semibold text-[#E5C76B] transition hover:text-[#B8962E]"
          >
            Change account type
          </Link>
        </p>

        {/* Login */}
        <p className="mt-3 text-center text-sm text-[#64748B]">
          Already have an account?{" "}
          <Link
            href="/login"
            className="font-semibold text-[#E5C76B] transition hover:text-[#B8962E]"
          >
            Sign in
          </Link>
        </p>
      </div>
    </main>
  );
}

export default function SignupPage() {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-screen items-center justify-center bg-[#0b1120]">
          <p className="text-[#E5C76B]">Loading...</p>
        </main>
      }
    >
      <SignupForm />
    </Suspense>
  );
}