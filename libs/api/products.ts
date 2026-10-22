
export interface Product {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  price: number;
  currency: string;
  stock_quantity: number;
  image_url: string | null;
  category: {
    id: string;
    name: string;
    slug: string;
  } | null;
  vendor: {
    id: string;
    name: string;
    verified: boolean;
  };
  created_at: string;
}

export interface ProductsResponse {
  data: Product[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface GetProductsOptions {
  q?: string;
  category?: string;
  page?: number;
  limit?: number;
}

async function fetchProducts(
  params: URLSearchParams,
): Promise<ProductsResponse> {
  const response = await fetch(`/api/products?${params.toString()}`, {
    method: "GET",
    headers: {
      Accept: "application/json",
    },
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error("Unable to load products.");
  }

  return (await response.json()) as ProductsResponse;
}

export async function getFeaturedProducts(): Promise<Product[]> {
  const params = new URLSearchParams({
    featured: "true",
    limit: "8",
  });

  const result = await fetchProducts(params);

  return result.data;
}

export async function getProducts(
  options: GetProductsOptions = {},
): Promise<ProductsResponse> {
  const params = new URLSearchParams({
    page: String(options.page ?? 1),
    limit: String(options.limit ?? 12),
  });

  if (options.q?.trim()) {
    params.set("q", options.q.trim());
  }

  if (options.category?.trim()) {
    params.set("category", options.category.trim());
  }

  return fetchProducts(params);
}
