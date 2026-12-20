
"use client";

import { type FormEvent, Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { createClient } from "@/libs/supabase/client";
import { Eye, EyeOff } from "lucide-react";


function LoginPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const confirmationStatus =
    searchParams.get("verified") === "1"
      ? "success"
      : searchParams.get("error") === "confirmation"
        ? "error"
        : null;

  async function handleLogin(event: FormEvent<HTMLFormElement>) {
    // Create the client on submit, not during render, so the page can be
    // prerendered at build time without Supabase environment variables.
    const supabase = createClient();

    event.preventDefault();

    setLoading(true);
    setError("");

    try {
      const { data, error: loginError } =
        await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });

      if (loginError || !data.user) {
        setError("Invalid email or password.");
        return;
      }

      // Fetch the user's actual authorization role from Supabase.
      const { data: roleRecord, error: roleError } = await supabase
        .from("user_roles")
        .select("role")
        .eq("user_id", data.user.id)
        .single();

      if (roleError || !roleRecord) {
        await supabase.auth.signOut();
        setError(
          "We couldn't verify your account permissions. Please contact support."
        );
        return;
      }

      // Redirect according to the verified database role.
      switch (roleRecord.role) {
  case "customer":
    router.replace("/customer/dashboard");
    break;

  case "vendor":
    router.replace("/vendor/dashboard");
    break;

  case "admin":
    router.replace("/admin/dashboard");
    break;

  default:
    await supabase.auth.signOut();
    setError("Your account role is invalid. Please contact support.");
}

      router.refresh();
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#0B1120] px-4 py-8">
      <div className="w-full max-w-md rounded-2xl border border-white/10 bg-[#111827] p-8 shadow-xl">
        {/* Header */}
        <div className="mb-8 text-center">
          <Link
            href="/"
            className="mb-4 inline-block text-2xl font-bold tracking-tight text-[#E5C76B]"
          >
            Verivo
          </Link>

          <h1 className="text-2xl font-bold text-[#F5F1E8]">
            Welcome back
          </h1>

          <p className="mt-2 text-sm text-[#A8A29A]">
            Sign in to continue to your Verivo account.
          </p>
        </div>

        {confirmationStatus === "success" && (
          <div
            role="status"
            className="mb-5 rounded-lg border border-emerald-400/20 bg-emerald-400/5 px-4 py-3 text-sm text-emerald-300"
          >
            Your email has been verified. Please sign in to continue.
          </div>
        )}

        {confirmationStatus === "error" && (
          <div
            role="alert"
            className="mb-5 rounded-lg border border-red-400/20 bg-red-400/5 px-4 py-3 text-sm text-red-300"
          >
            We could not verify that email link. It may have expired or already
            been used. Request a new confirmation email or contact support.
          </div>
        )}

        <form onSubmit={handleLogin} className="space-y-5">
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
              onChange={(event) => setEmail(event.target.value)}
              required
              autoComplete="email"
              className="w-full rounded-lg border border-white/10 bg-[#0B1120] px-4 py-3 text-sm text-[#F5F1E8] outline-none transition placeholder:text-[#777F8D] focus:border-[#D4AF37] focus:ring-2 focus:ring-[#D4AF37]/15"
            />
          </div>

          {/* Password */}
          <div>
            <div className="mb-2 flex items-center justify-between">
              <label
                htmlFor="password"
                className="block text-sm font-medium text-[#F5F1E8]"
              >
                Password
              </label>

              <Link
                href="/forgot-password"
                className="text-xs font-medium text-[#E5C76B] transition hover:text-[#B8962E]"
              >
                Forgot password?
              </Link>
            </div>

            <div className="relative">
              <input
                id="password"
                type={showPassword ? "text" : "password"}
                placeholder="Enter your password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                required
                autoComplete="current-password"
                className="w-full rounded-lg border border-white/10 bg-[#0B1120] px-4 py-3 pr-12 text-sm text-[#F5F1E8] outline-none transition placeholder:text-[#777F8D] focus:border-[#D4AF37] focus:ring-2 focus:ring-[#D4AF37]/15"
              />
              <button
                type="button"
                onClick={() => setShowPassword((visible) => !visible)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                aria-pressed={showPassword}
                className="absolute inset-y-0 right-0 flex w-11 items-center justify-center rounded-r-lg text-[#A8A29A] transition hover:text-[#E5C76B] focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#D4AF37]"
              >
                {showPassword ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
              </button>
            </div>
          </div>

          {/* Error */}
          {error && (
            <div
              role="alert"
              className="rounded-lg border border-red-400/20 bg-red-400/5 px-4 py-3 text-sm text-red-300"
            >
              {error}
            </div>
          )}

          {/* Submit */}
          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-lg bg-[#D4AF37] px-4 py-3.5 text-sm font-semibold text-[#0B1120] transition hover:bg-[#E5C76B] focus:outline-none focus:ring-2 focus:ring-[#D4AF37] focus:ring-offset-2 focus:ring-offset-[#111827] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading ? "Signing in..." : "Sign in"}
          </button>
        </form>

        {/* Register */}
        <p className="mt-6 text-center text-sm text-[#A8A29A]">
          Don&apos;t have an account?{" "}
          <Link
            href="/register"
            className="font-semibold text-[#E5C76B] transition hover:text-[#B8962E]"
          >
            Create an account
          </Link>
        </p>
      </div>
    </main>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-screen items-center justify-center bg-[#0B1120] px-4">
          <p className="text-sm text-[#A8A29A]">Loading sign-in...</p>
        </main>
      }
    >
      <LoginPageContent />
    </Suspense>
  );
}
