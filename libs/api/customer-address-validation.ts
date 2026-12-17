export type CustomerAddressInput = {
  label: string;
  recipientName: string;
  phone: string;
  addressLine: string;
  addressLine2: string | null;
  city: string;
  state: string;
  country: string;
  latitude: number | null;
  longitude: number | null;
  isDefault: boolean;
};

export type AddressPayloadResult =
  | { valid: true; value: CustomerAddressInput }
  | { valid: false; error: string };

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function isAddressUuid(value: unknown): value is string {
  return typeof value === "string" && UUID_PATTERN.test(value);
}

function cleanText(value: unknown, min: number, max: number): string | null {
  if (typeof value !== "string") return null;
  const cleaned = value.trim();
  if (cleaned.length < min || cleaned.length > max || /[\u0000-\u001f\u007f]/.test(cleaned)) return null;
  return cleaned;
}

export function parseCustomerAddressPayload(value: unknown): AddressPayloadResult {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return { valid: false, error: "A valid address is required." };
  }

  const payload = value as Record<string, unknown>;
  const label = cleanText(payload.label, 1, 40);
  const recipientName = cleanText(payload.recipientName, 2, 120);
  const phone = cleanText(payload.phone, 7, 24);
  const addressLine = cleanText(payload.addressLine, 3, 200);
  const city = cleanText(payload.city, 2, 100);
  const state = cleanText(payload.state, 2, 100);
  const country = cleanText(payload.country, 2, 100);

  if (!label || !recipientName || !phone || !addressLine || !city || !state || !country) {
    return { valid: false, error: "Complete all required address fields using the stated length limits." };
  }

  if (!/^[+]?[0-9][0-9 ()-]{5,22}[0-9]$/.test(phone)) {
    return { valid: false, error: "Enter a valid contact number, including country code where appropriate." };
  }

  let addressLine2: string | null = null;
  if (payload.addressLine2 !== undefined && payload.addressLine2 !== null && payload.addressLine2 !== "") {
    addressLine2 = cleanText(payload.addressLine2, 1, 200);
    if (!addressLine2) return { valid: false, error: "The additional address line must be 1–200 characters." };
  }

  const hasLatitude = payload.latitude !== undefined && payload.latitude !== null && payload.latitude !== "";
  const hasLongitude = payload.longitude !== undefined && payload.longitude !== null && payload.longitude !== "";
  if (hasLatitude !== hasLongitude) {
    return { valid: false, error: "Latitude and longitude must be provided together." };
  }

  let latitude: number | null = null;
  let longitude: number | null = null;
  if (hasLatitude && hasLongitude) {
    if (typeof payload.latitude !== "number" || typeof payload.longitude !== "number" ||
        !Number.isFinite(payload.latitude) || !Number.isFinite(payload.longitude) ||
        payload.latitude < -90 || payload.latitude > 90 ||
        payload.longitude < -180 || payload.longitude > 180) {
      return { valid: false, error: "Enter valid latitude and longitude coordinates." };
    }
    latitude = payload.latitude;
    longitude = payload.longitude;
  }

  if (payload.isDefault !== undefined && typeof payload.isDefault !== "boolean") {
    return { valid: false, error: "Default-address selection must be true or false." };
  }

  return {
    valid: true,
    value: {
      label,
      recipientName,
      phone,
      addressLine,
      addressLine2,
      city,
      state,
      country,
      latitude,
      longitude,
      isDefault: payload.isDefault === true,
    },
  };
}

export function getAddressMutationStatus(message: string, code?: string): number {
  if (code === "42501" || message.includes("Customer address access required")) return 403;
  if (message.includes("Address not found")) return 404;
  if (code === "23505") return 409;
  if (code === "23514" || code === "22P02" || message.includes("Invalid address") || message.includes("A valid address")) return 400;
  return 500;
}
