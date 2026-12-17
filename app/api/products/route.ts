import { NextRequest, NextResponse } from "next/server";
import { getPublicProducts } from "@/libs/api/public-products";
import { parseProductDiscoveryParams } from "@/libs/api/product-discovery";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const parsed = parseProductDiscoveryParams(request.nextUrl.searchParams);
  if (!parsed.valid) {
    return NextResponse.json({ error: parsed.error }, { status: 400 });
  }

  const result = await getPublicProducts(parsed.value);

  if (result.error) {
    return NextResponse.json(
      { error: "Unable to load products. Please try again later." },
      { status: 500 },
    );
  }

  return NextResponse.json({
    data: result.products,
    pagination: {
      page: result.page,
      limit: parsed.value.limit,
      total: result.count,
      totalPages: Math.ceil(result.count / parsed.value.limit),
    },
    filters: {
      q: parsed.value.query ?? "",
      category: parsed.value.category ?? "",
      sort: parsed.value.sort,
    },
  });
}
