import type { EmailOtpType } from "@supabase/supabase-js";
import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { createClient } from "@/libs/supabase/server";

export async function GET(request: NextRequest) {
  const requestUrl = new URL(request.url);
  const supabase = createClient(await cookies());

  const code = requestUrl.searchParams.get("code");
  const tokenHash = requestUrl.searchParams.get("token_hash");
  const otpType = requestUrl.searchParams.get("type");

  let confirmationError: Error | null = null;

  if (code) {
    // Supabase's default confirmation email redirects back with a PKCE code.
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    confirmationError = error;
  } else if (
    tokenHash &&
    (otpType === "email" || otpType === "signup")
  ) {
    // Also support a customized Supabase email template that sends a token hash.
    const { error } = await supabase.auth.verifyOtp({
      token_hash: tokenHash,
      type: otpType as EmailOtpType,
    });
    confirmationError = error;
  } else {
    confirmationError = new Error("Missing or invalid confirmation parameters.");
  }

  if (confirmationError) {
    return NextResponse.redirect(
      new URL("/login?error=confirmation", requestUrl.origin)
    );
  }

  // Email confirmation should not silently sign the user into the marketplace.
  // Clear only this browser's newly-created session; the user must sign in manually.
  await supabase.auth.signOut({ scope: "local" });

  return NextResponse.redirect(
    new URL("/login?verified=1", requestUrl.origin)
  );
}
