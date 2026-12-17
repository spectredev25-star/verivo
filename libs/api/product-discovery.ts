export const PRODUCT_PAGE_SIZE = 12;
export const MAX_PRODUCT_PAGE_SIZE = 24;
export const MAX_PRODUCT_PAGE = 1_000;
export const MAX_PRODUCT_SEARCH_LENGTH = 100;
export const MAX_CATEGORY_SLUG_LENGTH = 80;

export type ProductSort = "newest" | "price_asc" | "price_desc" | "name_asc";

export type ProductDiscoveryParams = {
  page: number;
  limit: number;
  query?: string;
  category?: string;
  sort: ProductSort;
};

export type ParseResult =
  | { valid: true; value: ProductDiscoveryParams }
  | { valid: false; error: string };

const SORTS = new Set<ProductSort>(["newest", "price_asc", "price_desc", "name_asc"]);
const CATEGORY_SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

function parseBoundedInteger(value: string | null, fallback: number, max: number) {
  if (value === null) return fallback;
  if (!/^\\d+$/.test(value)) return null;
  const parsed = Number(value);
  return Number.isSafeInteger(parsed) && parsed >= 1 && parsed <= max ? parsed : null;
}

export function parseProductDiscoveryParams(params: URLSearchParams): ParseResult {
  const page = parseBoundedInteger(params.get("page"), 1, MAX_PRODUCT_PAGE);
  const limit = parseBoundedInteger(params.get("limit"), PRODUCT_PAGE_SIZE, MAX_PRODUCT_PAGE_SIZE);
  if (page === null) return { valid: false, error: "Page must be an integer between 1 and 1000." };
  if (limit === null) return { valid: false, error: "Page size must be an integer between 1 and 24." };

  const rawQuery = params.get("q");
  const query = rawQuery?.trim();
  if (query && (query.length > MAX_PRODUCT_SEARCH_LENGTH || /[\\u0000-\\u001f\\u007f]/.test(query))) {
    return { valid: false, error: "Search must be 100 characters or fewer and contain no control characters." };
  }

  const rawCategory = params.get("category")?.trim();
  if (rawCategory && (rawCategory.length > MAX_CATEGORY_SLUG_LENGTH || !CATEGORY_SLUG.test(rawCategory))) {
    return { valid: false, error: "Choose a valid product category." };
  }

  const rawSort = params.get("sort") ?? "newest";
  if (!SORTS.has(rawSort as ProductSort)) {
    return { valid: false, error: "Choose a supported sort order." };
  }

  return {
    valid: true,
    value: {
      page,
      limit,
      query: query || undefined,
      category: rawCategory || undefined,
      sort: rawSort as ProductSort,
    },
  };
}
