"use client";

import { useState } from "react";

type Props = { productId: string };

export default function ProductImageUploader({ productId }: Props) {
  const [files, setFiles] = useState<File[]>([]);
  const [altText, setAltText] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function uploadImages() {
    setBusy(true);
    setMessage("");
    setError("");

    try {
      for (const file of files) {
        const formData = new FormData();
        formData.append("file", file);
        formData.append("alt_text", altText);

        const response = await fetch(
          `/api/vendor/products/${productId}/images`,
          { method: "POST", body: formData },
        );
        const result = await response.json();

        if (!response.ok) {
          throw new Error(result.error || "Unable to upload product image.");
        }
      }

      setFiles([]);
      setAltText("");
      setMessage("Product image upload completed.");
    } catch (uploadError) {
      setError(
        uploadError instanceof Error
          ? uploadError.message
          : "Unable to upload product images. Please try again.",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="mt-6 rounded-2xl border border-white/10 bg-[#0D121C] p-5 sm:p-6">
      <h2 className="text-lg font-semibold text-[#F5F1E8]">Product images</h2>
      <p className="mt-2 text-sm leading-6 text-[#A8A29A]">
        Upload JPEG, PNG, or WebP images in batches of up to five. Each image
        must be 5 MB or smaller. Files are validated again by the server.
      </p>

      <label className="mt-5 block text-sm font-medium text-[#E7E3D9]" htmlFor="product-images">
        Choose images
      </label>
      <input
        id="product-images"
        type="file"
        accept="image/jpeg,image/png,image/webp"
        multiple
        disabled={busy}
        onChange={(event) => {
          setError("");
          const selected = Array.from(event.target.files ?? []);
          if (selected.length > 5) {
            setError("Choose no more than five images at a time.");
            setFiles([]);
            return;
          }
          if (selected.some((file) => file.size > 5 * 1024 * 1024)) {
            setError("Each image must be 5 MB or smaller.");
            setFiles([]);
            return;
          }
          setFiles(selected);
        }}
        className="mt-2 block w-full rounded-xl border border-white/10 bg-[#080B12] p-3 text-sm text-[#A8A29A] file:mr-4 file:rounded-lg file:border-0 file:bg-[#D4AF37] file:px-3 file:py-2 file:text-sm file:font-semibold file:text-[#080B12]"
      />

      {files.length > 0 && (
        <ul className="mt-3 space-y-1 text-xs text-[#A8A29A]">
          {files.map((file) => <li key={file.name + file.lastModified}>{file.name}</li>)}
        </ul>
      )}

      <label className="mt-4 block text-sm font-medium text-[#E7E3D9]" htmlFor="product-image-alt">
        Image description (optional)
      </label>
      <input
        id="product-image-alt"
        value={altText}
        onChange={(event) => setAltText(event.target.value.slice(0, 200))}
        maxLength={200}
        disabled={busy}
        className="mt-2 w-full rounded-xl border border-white/10 bg-[#080B12] px-4 py-3 text-sm text-white outline-none focus:border-[#D4AF37]/60"
        placeholder="Describe the product image"
      />

      {error && <p role="alert" className="mt-4 text-sm text-red-300">{error}</p>}
      {message && <p role="status" className="mt-4 text-sm text-emerald-300">{message}</p>}

      <button
        type="button"
        onClick={uploadImages}
        disabled={busy || files.length === 0}
        className="mt-5 rounded-full bg-[#D4AF37] px-5 py-3 text-sm font-semibold text-[#080B12] transition hover:bg-[#E5C76B] disabled:cursor-not-allowed disabled:opacity-50"
      >
        {busy ? "Uploading..." : "Upload images"}
      </button>
    </section>
  );
}
