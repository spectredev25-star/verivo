
"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

type Category = {
  id: string;
  name: string;
};

type Props = {
  categories: Category[];
};

export default function CreateProductForm({ categories }: Props) {
  const router = useRouter();

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [price, setPrice] = useState("");
  const [stock, setStock] = useState("1");
  const [categoryId, setCategoryId] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState("");
  const [imageFiles, setImageFiles] = useState<File[]>([]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setError("");
    setSuccess("");

    const parsedPrice = Number(price);
    const parsedStock = Number(stock);

    if (!name.trim() || name.trim().length < 2) {
      setError("Enter a product name with at least 2 characters.");
      return;
    }

    if (!Number.isFinite(parsedPrice) || parsedPrice <= 0) {
      setError("Enter a valid price greater than zero.");
      return;
    }

    if (!Number.isSafeInteger(parsedStock) || parsedStock < 0) {
      setError("Stock must be a whole number of zero or more.");
      return;
    }

    if (!categoryId) {
      setError("Select a product category.");
      return;
    }

    setSaving(true);

    try {
      const response = await fetch("/api/vendor/products", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({
          name: name.trim(),
          description: description.trim(),
          price: parsedPrice,
          stock_quantity: parsedStock,
          category_id: categoryId,
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        setError(result.error ?? "Unable to create your product.");
        return;
      }

      const productId = result.product?.id as string | undefined;
      if (productId && imageFiles.length > 0) {
        for (const file of imageFiles) {
          const formData = new FormData();
          formData.append("file", file);
          const imageResponse = await fetch(`/api/vendor/products/${productId}/images`, {
            method: "POST",
            body: formData,
          });
          const imageResult = await imageResponse.json();
          if (!imageResponse.ok) {
            setError(imageResult.error ?? "Product saved, but an image could not be uploaded. You can retry from the edit product page.");
            router.push(`/vendor/dashboard/products/${productId}/edit`);
            return;
          }
        }
      }

      setSuccess("Product created successfully as a draft.");

      router.push("/vendor/dashboard/products");
      router.refresh();
    } catch {
      setError("Unable to reach the server. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  const inputClass =
    "mt-2 w-full rounded-xl border border-white/10 bg-[#080B12] px-4 py-3 text-sm text-[#F5F1E8] outline-none transition placeholder:text-[#626977] focus:border-[#D4AF37]/60 focus:ring-2 focus:ring-[#D4AF37]/10";

  const labelClass = "text-sm font-medium text-[#E7E3D9]";

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div>
        <label htmlFor="name" className={labelClass}>
          Product name <span className="text-[#E5C76B]">*</span>
        </label>
        <input
          id="name"
          name="name"
          value={name}
          onChange={(event) => setName(event.target.value)}
          maxLength={150}
          required
          placeholder="e.g. Heritage Rice Pack"
          className={inputClass}
        />
        <p className="mt-2 text-xs text-[#626977]">
          Use a clear name customers can easily recognise.
        </p>
      </div>

      <div>
        <label htmlFor="description" className={labelClass}>
          Product description
        </label>
        <textarea
          id="description"
          name="description"
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          maxLength={5000}
          rows={5}
          placeholder="Describe the product, its features, quality, and intended use."
          className={inputClass}
        />
        <p className="mt-2 text-xs text-[#626977]">
          {description.length}/5000 characters
        </p>
      </div>

      <div className="grid gap-6 sm:grid-cols-2">
        <div>
          <label htmlFor="price" className={labelClass}>
            Price (NGN) <span className="text-[#E5C76B]">*</span>
          </label>
          <div className="relative mt-2">
            <span className="absolute left-4 top-1/2 -translate-y-1/2 text-sm text-[#A8A29A]">
              ₦
            </span>
            <input
              id="price"
              name="price"
              type="number"
              min="0.01"
              step="0.01"
              value={price}
              onChange={(event) => setPrice(event.target.value)}
              required
              placeholder="8400"
              className={`${inputClass} mt-0 pl-9`}
            />
          </div>
        </div>

        <div>
          <label htmlFor="stock" className={labelClass}>
            Available stock <span className="text-[#E5C76B]">*</span>
          </label>
          <input
            id="stock"
            name="stock"
            type="number"
            min="0"
            step="1"
            value={stock}
            onChange={(event) => setStock(event.target.value)}
            required
            className={inputClass}
          />
        </div>
      </div>

      <div>
        <label htmlFor="category" className={labelClass}>
          Category <span className="text-[#E5C76B]">*</span>
        </label>
        <select
          id="category"
          name="category_id"
          value={categoryId}
          onChange={(event) => setCategoryId(event.target.value)}
          required
          className={inputClass}
        >
          <option value="">Select a category</option>
          {categories.map((category) => (
            <option key={category.id} value={category.id}>
              {category.name}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label htmlFor="product-images" className={labelClass}>Product images (optional)</label>
        <input
          id="product-images"
          type="file"
          accept="image/jpeg,image/png,image/webp"
          multiple
          onChange={(event) => setImageFiles(Array.from(event.target.files ?? []).slice(0, 5))}
          className={`${inputClass} file:mr-3 file:rounded-lg file:border-0 file:bg-[#D4AF37] file:px-3 file:py-2 file:text-sm file:font-semibold file:text-[#080B12]`}
        />
        <p className="mt-2 text-xs text-[#626977]">Up to five JPEG, PNG, or WebP images. Maximum 4 MB each; the server validates every file.</p>
        {imageFiles.length > 0 && <p className="mt-2 text-xs text-[#A8A29A]">{imageFiles.length} image(s) selected.</p>}
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-red-400/20 bg-red-400/[0.06] p-4 text-sm text-red-300"
        >
          {error}
        </div>
      )}

      {success && (
        <div
          role="status"
          className="rounded-xl border border-emerald-400/20 bg-emerald-400/[0.06] p-4 text-sm text-emerald-300"
        >
          {success}
        </div>
      )}

      <div className="flex flex-col-reverse gap-3 border-t border-white/[0.07] pt-6 sm:flex-row sm:justify-end">
        <Link
          href="/vendor/dashboard#products"
          className="inline-flex items-center justify-center rounded-xl border border-white/10 px-5 py-3 text-sm font-medium text-[#A8A29A] transition hover:bg-white/[0.04] hover:text-white"
        >
          Cancel
        </Link>

        <button
          type="submit"
          disabled={saving || categories.length === 0}
          className="inline-flex items-center justify-center rounded-xl bg-[#D4AF37] px-6 py-3 text-sm font-semibold text-[#080B12] transition hover:bg-[#E5C76B] disabled:cursor-not-allowed disabled:opacity-50"
        >
          {saving ? "Creating product..." : "Create draft"}
        </button>
      </div>

      {categories.length === 0 && (
        <p className="text-sm text-amber-300">
          No active categories are available. Contact an administrator before
          creating a product.
        </p>
      )}
    </form>
  );
}
