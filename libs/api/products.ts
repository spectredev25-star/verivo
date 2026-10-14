
export interface Product {
  id: string;
  name: string;
  slug: string;
  price: number;
  currency: string;
  image_url: string | null;
  vendor: {
    id: string;
    name: string;
    verified: boolean;
  };
}

interface ProductsResponse {
  data: Product[];
}

export async function getFeaturedProducts(): Promise<Product[]> {
  const response = await fetch("/api/products?featured=true&limit=8", {
    method: "GET",
    headers: {
      Accept: "application/json",
    },
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error("Unable to load featured products.");
  }

  const result: ProductsResponse = await response.json();

  return result.data;
}
