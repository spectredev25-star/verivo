const ORDER_UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function isOrderUuid(value: unknown): value is string {
  return typeof value === "string" && ORDER_UUID.test(value);
}

export function getReservationHttpStatus(code?: string): number {
  if (code === "42501") return 403;
  if (code === "P0002") return 404;
  if (code === "P0001" || code === "23505" || code === "23514") return 409;
  if (code === "22023" || code === "22P02") return 400;
  return 500;
}
