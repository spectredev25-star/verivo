import { NextRequest, NextResponse } from "next/server";
import { getPublicProducts } from "@/libs/api/public-products";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const pageValue = Number(params.get("page") ?? "1");
  const limitValue = Number(params.get("limit") ?? "12");
  const page = Number.isSafeInteger(pageValue) && pageValue > 0 ? pageValue : 1;
  const limit =
    Number.isSafeInteger(limitValue) && limitValue > 0
      ? Math.min(limitValue, 50)
      : 12;

  const result = await getPublicProducts({
    page,
    limit,
    query: params.get("q") ?? undefined,
    category: params.get("category") ?? undefined,
  });

  if (result.error) {
    return NextResponse.json(
      { error: "Unable to load products. Please try again later." },
      { status: 500 },
    );
  }

  return NextResponse.json({
    data: result.products,
    pagination: {
      page,
      limit,
      total: result.count,
      totalPages: Math.ceil(result.count / limit),
    },
  });
}
