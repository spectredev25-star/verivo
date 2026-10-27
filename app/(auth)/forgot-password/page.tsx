
"use client";

import { type FormEvent, useState } from "react";
import Link from "next/link";
import { createClient } from "@/libs/supabase/client";

export default function ForgotPasswordPage() {

  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    // Create the client on submit, not during render, so the page can be
    // prerendered at build time without Supabase environment variables.
    const supabase = createClient();

    event.preventDefault();

    setLoading(true);
    setError("");
    setSuccess(false);

    try {
      const { error: resetError } =
        await supabase.auth.resetPasswordForEmail(email.trim(), {
          redirectTo: `${window.location.origin}/reset-password`,
        });

      if (resetError) {
        setError(
          "We couldn't send the reset email. Please check your email and try again."
        );
        return;
      }

      setSuccess(true);
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#0B1120] px-4 py-8">
      <div className="w-full max-w-md rounded-2xl border border-white/10 bg-[#111827] p-8 shadow-xl">
        <div className="mb-8 text-center">
          <Link
            href="/"
            className="mb-4 inline-block text-2xl font-bold tracking-tight text-[#E5C76B]"
          >
            Verivo
          </Link>

          <h1 className="text-2xl font-bold text-[#F5F1E8]">
            Forgot your password?
          </h1>

          <p className="mt-2 text-sm leading-6 text-[#A8A29A]">
            Enter the email address associated with your account.
            We&apos;ll send you instructions to reset your password.
          </p>
        </div>

        {success ? (
          <div
            role="status"
            className="rounded-lg border border-emerald-400/20 bg-emerald-400/5 p-4 text-sm leading-6 text-emerald-300"
          >
            If an account exists for that email, password-reset
            instructions will be sent. Check your inbox and spam folder.
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-5">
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

            {error && (
              <div
                role="alert"
                className="rounded-lg border border-red-400/20 bg-red-400/5 px-4 py-3 text-sm text-red-300"
              >
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-lg bg-[#D4AF37] px-4 py-3.5 text-sm font-semibold text-[#0B1120] transition hover:bg-[#E5C76B] focus:outline-none focus:ring-2 focus:ring-[#D4AF37] focus:ring-offset-2 focus:ring-offset-[#111827] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loading ? "Sending instructions..." : "Send reset link"}
            </button>
          </form>
        )}

        <p className="mt-6 text-center text-sm text-[#A8A29A]">
          Remember your password?{" "}
          <Link
            href="/login"
            className="font-semibold text-[#E5C76B] transition hover:text-[#B8962E]"
          >
            Back to sign in
          </Link>
        </p>
      </div>
    </main>
  );
}
