
import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { createClient } from "@/libs/supabase/server";

export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const cookieStore = await cookies();
  const supabase = createClient(cookieStore);

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.redirect(new URL("/login", _request.url));
  }

  const { data: role, error: roleError } = await supabase
    .from("user_roles")
    .select("role")
    .eq("user_id", user.id)
    .maybeSingle();

  if (roleError || role?.role !== "admin") {
    return NextResponse.redirect(
      new URL("/unauthorized", _request.url)
    );
  }

  const { data: application, error } = await supabase
    .from("vendor_verifications")
    .select("document_path")
    .eq("id", id)
    .maybeSingle();

  if (error || !application?.document_path) {
    return new Response("Verification document not found.", {
      status: 404,
    });
  }

  const { data: signedUrl, error: signedUrlError } =
    await supabase.storage
      .from("vendor-documents")
      .createSignedUrl(application.document_path, 60);

  if (signedUrlError || !signedUrl?.signedUrl) {
    return new Response("Could not open the verification document.", {
      status: 500,
    });
  }

  return NextResponse.redirect(signedUrl.signedUrl);
}
