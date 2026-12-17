import { describe, expect, it } from "vitest";
import { getReservationHttpStatus, isOrderUuid } from "@/libs/api/inventory-reservation-validation";

describe("inventory reservation validation", () => {
  it("accepts canonical order UUIDs", () => {
    expect(isOrderUuid("86000000-0000-4000-8000-000000000001")).toBe(true);
  });

  it("rejects malformed identifiers", () => {
    expect(isOrderUuid("../orders")).toBe(false);
    expect(isOrderUuid("")).toBe(false);
    expect(isOrderUuid(null)).toBe(false);
  });

  it("maps reservation conflicts and authorization failures safely", () => {
    expect(getReservationHttpStatus("42501")).toBe(403);
    expect(getReservationHttpStatus("P0002")).toBe(404);
    expect(getReservationHttpStatus("P0001")).toBe(409);
    expect(getReservationHttpStatus("23514")).toBe(409);
    expect(getReservationHttpStatus("22023")).toBe(400);
    expect(getReservationHttpStatus("XX000")).toBe(500);
  });
});
