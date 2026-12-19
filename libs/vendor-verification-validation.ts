const MAX_FILE_SIZE = 5 * 1024 * 1024;

const ALLOWED_TYPES: Record<string, string> = {
  "application/pdf": "pdf",
  "image/jpeg": "jpg",
  "image/png": "png",
};

export type VerificationFile = Pick<File, "size" | "type">;

export type VerificationFileValidation =
  | { valid: true; extension: string }
  | { valid: false; error: string };

export function validateVerificationFile(
  file: VerificationFile | null,
): VerificationFileValidation {
  if (!file || file.size === 0) {
    return {
      valid: false,
      error: "Please upload a supporting document or image.",
    };
  }

  if (file.size > MAX_FILE_SIZE) {
    return { valid: false, error: "The file must be 5 MB or smaller." };
  }

  const extension = ALLOWED_TYPES[file.type];
  if (!extension) {
    return { valid: false, error: "Upload a PDF, JPEG, or PNG file." };
  }

  return { valid: true, extension };
}

export function hasValidVerificationFileSignature(
  bytes: Uint8Array,
  mimeType: string,
): boolean {
  if (mimeType === "application/pdf") {
    return bytes.length >= 5 &&
      bytes[0] === 0x25 && bytes[1] === 0x50 &&
      bytes[2] === 0x44 && bytes[3] === 0x46 && bytes[4] === 0x2d;
  }

  if (mimeType === "image/jpeg") {
    return bytes.length >= 3 &&
      bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  }

  if (mimeType === "image/png") {
    return bytes.length >= 8 &&
      bytes[0] === 0x89 && bytes[1] === 0x50 &&
      bytes[2] === 0x4e && bytes[3] === 0x47 &&
      bytes[4] === 0x0d && bytes[5] === 0x0a &&
      bytes[6] === 0x1a && bytes[7] === 0x0a;
  }

  return false;
}
