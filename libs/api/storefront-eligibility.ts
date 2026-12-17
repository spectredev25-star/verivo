export function isPubliclyEligibleStore(status: unknown): status is "active" {
  return status === "active";
}

export function isPubliclyEligibleListing(
  storeStatus: unknown,
  productStatus: unknown,
  stockQuantity: unknown,
): boolean {
  return isPubliclyEligibleStore(storeStatus)
    && productStatus === "active"
    && typeof stockQuantity === "number"
    && Number.isInteger(stockQuantity)
    && stockQuantity > 0;
}
