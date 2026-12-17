import { describe, expect, it } from "vitest";
import {
  getAddressMutationStatus,
  isAddressUuid,
  parseCustomerAddressPayload,
} from "../libs/api/customer-address-validation";

const validAddress = {
  label: "Home",
  recipientName: "Ada Lovelace",
  phone: "+234 801 234 5678",
  addressLine: "12 Example Street",
  addressLine2: "Flat 4",
  city: "Lokoja",
  state: "Kogi",
  country: "Nigeria",
};

describe("customer address validation", () => {
  it("accepts required address fields and optional second line", () => {
    expect(parseCustomerAddressPayload(validAddress)).toEqual({
      valid: true,
      value: {
        ...validAddress,
        latitude: null,
        longitude: null,
        isDefault: false,
      },
    });
  });

  it("accepts a valid coordinate pair and explicit default flag", () => {
    expect(parseCustomerAddressPayload({
      ...validAddress,
      latitude: 7.8023,
      longitude: 6.7333,
      isDefault: true,
    })).toMatchObject({
      valid: true,
      value: { latitude: 7.8023, longitude: 6.7333, isDefault: true },
    });
  });

  it("rejects missing, oversized and control-character fields", () => {
    expect(parseCustomerAddressPayload({ ...validAddress, city: "" }).valid).toBe(false);
    expect(parseCustomerAddressPayload({ ...validAddress, recipientName: "A" }).valid).toBe(false);
    expect(parseCustomerAddressPayload({ ...validAddress, addressLine: "x".repeat(201) }).valid).toBe(false);
    expect(parseCustomerAddressPayload({ ...validAddress, state: "Kogi\nState" }).valid).toBe(false);
  });

  it("rejects invalid phone numbers and malformed coordinates", () => {
    expect(parseCustomerAddressPayload({ ...validAddress, phone: "call me" }).valid).toBe(false);
    expect(parseCustomerAddressPayload({ ...validAddress, latitude: 7 }).valid).toBe(false);
    expect(parseCustomerAddressPayload({ ...validAddress, latitude: 91, longitude: 6 }).valid).toBe(false);
    expect(parseCustomerAddressPayload({ ...validAddress, latitude: 7, longitude: 181 }).valid).toBe(false);
    expect(parseCustomerAddressPayload({ ...validAddress, latitude: "7", longitude: 6 }).valid).toBe(false);
  });

  it("does not trust or forward a client-supplied owner identifier", () => {
    const parsed = parseCustomerAddressPayload({ ...validAddress, user_id: "attacker-id" });
    expect(parsed.valid).toBe(true);
    if (parsed.valid) expect("user_id" in parsed.value).toBe(false);
  });

  it("validates UUIDs and maps safe database errors", () => {
    expect(isAddressUuid("60000000-0000-4000-8000-000000000001")).toBe(true);
    expect(isAddressUuid("bad-id")).toBe(false);
    expect(getAddressMutationStatus("Customer address access required")).toBe(403);
    expect(getAddressMutationStatus("Address not found")).toBe(404);
    expect(getAddressMutationStatus("Invalid address")).toBe(400);
    expect(getAddressMutationStatus("unexpected")).toBe(500);
  });
});
