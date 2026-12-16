const MAX_FILE_SIZE = 10 * 1024 * 1024;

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
    return { valid: false, error: "The file must be 10 MB or smaller." };
  }

  const extension = ALLOWED_TYPES[file.type];

  if (!extension) {
    return {
      valid: false,
      error: "Upload a PDF, JPEG, or PNG file.",
    };
  }

  return { valid: true, extension };
}
