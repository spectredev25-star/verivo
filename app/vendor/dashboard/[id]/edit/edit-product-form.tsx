
"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { LoaderCircle, Save } from "lucide-react";

type Product = {
  id: string;
  name: string;
  description: string;
  price: number;
  stock_quantity: number;
  category_id: string;
};

type Category = {
  id: string;
  name: string;
};

type Props = {
  product: Product;
  categories: Category[];
  disabled: boolean;
};

export default function EditProductForm({
  product,
  categories,
  disabled,
}: Props) {
  const router = useRouter();

  const [name, setName] = useState(product.name);
  const [description, setDescription] = useState(product.description);
  const [price, setPrice] = useState(String(product.price));
  const [stock, setStock] = useState(String(product.stock_quantity));
  const [categoryId, setCategoryId] = useState(product.category_id);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSuccess("");

    const parsedPrice = Number(price);
    const parsedStock = Number(stock);

    if (!Number.isFinite(parsedPrice) || parsedPrice <= 0) {
      setError("Enter a valid price greater than zero.");
      return;
    }

    if (!Number.isSafeInteger(parsedStock) || parsedStock < 0) {
      setError("Stock must be a whole number of zero or more.");
      return;
    }

    if (!categoryId) {
      setError("Please select a category.");
      return;
    }

    setSaving(true);

    try {
      const response = await fetch("/api/vendor/products", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          product_id: product.id,
          name,
          description,
          price: parsedPrice,
          stock_quantity: parsedStock,
          category_id: categoryId,
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        setError(result.error || "Unable to update this product.");
        return;
      }

      setSuccess("Product updated successfully.");
      router.refresh();
      router.push("/vendor/dashboard/products");
    } catch {
      setError("A network error occurred. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  const fieldClass =
    "mt-2 w-full rounded-xl border border-white/10 bg-[#080B12] px-4 py-3 text-sm text-[#F5F1E8] outline-none transition placeholder:text-[#626977] focus:border-[#D4AF37]/50 disabled:cursor-not-allowed disabled:opacity-50";

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div>
        <label htmlFor="name" className="text-sm font-medium">
          Product name
        </label>
        <input
          id="name"
          required
          minLength={2}
          maxLength={150}
          value={name}
          onChange={(event) => setName(event.target.value)}
          className={fieldClass}
          disabled={disabled || saving}
        />
      </div>

      <div>
        <label htmlFor="description" className="text-sm font-medium">
          Description
        </label>
        <textarea
          id="description"
          maxLength={5000}
          rows={5}
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          placeholder="Describe the product for your customers."
          className={fieldClass}
          disabled={disabled || saving}
        />
        <p className="mt-1 text-right text-[11px] text-[#626977]">
          {description.length}/5000
        </p>
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="price" className="text-sm font-medium">
            Price (NGN)
          </label>
          <input
            id="price"
            type="number"
            required
            min="0.01"
            step="0.01"
            value={price}
            onChange={(event) => setPrice(event.target.value)}
            className={fieldClass}
            disabled={disabled || saving}
          />
        </div>

        <div>
          <label htmlFor="stock" className="text-sm font-medium">
            Stock quantity
          </label>
          <input
            id="stock"
            type="number"
            required
            min="0"
            step="1"
            value={stock}
            onChange={(event) => setStock(event.target.value)}
            className={fieldClass}
            disabled={disabled || saving}
          />
        </div>
      </div>

      <div>
        <label htmlFor="category" className="text-sm font-medium">
          Category
        </label>
        <select
          id="category"
          required
          value={categoryId}
          onChange={(event) => setCategoryId(event.target.value)}
          className={fieldClass}
          disabled={disabled || saving}
        >
          <option value="">Select a category</option>
          {categories.map((category) => (
            <option key={category.id} value={category.id}>
              {category.name}
            </option>
          ))}
        </select>
      </div>

      {error && (
        <p
          role="alert"
          className="rounded-xl border border-red-400/20 bg-red-400/[0.06] p-3 text-sm text-red-300"
        >
          {error}
        </p>
      )}

      {success && (
        <p
          role="status"
          className="rounded-xl border border-emerald-400/20 bg-emerald-400/[0.06] p-3 text-sm text-emerald-300"
        >
          {success}
        </p>
      )}

      <div className="flex flex-wrap gap-3 border-t border-white/[0.07] pt-5">
        <button
          type="submit"
          disabled={disabled || saving}
          className="inline-flex items-center gap-2 rounded-xl bg-[#D4AF37] px-5 py-3 text-sm font-semibold text-[#080B12] transition hover:bg-[#E5C76B] disabled:cursor-not-allowed disabled:opacity-50"
        >
          {saving ? (
            <LoaderCircle size={16} className="animate-spin" />
          ) : (
            <Save size={16} />
          )}
          {saving ? "Saving changes..." : "Save changes"}
        </button>

        <button
          type="button"
          onClick={() => router.push("/vendor/dashboard/products")}
          disabled={saving}
          className="rounded-xl border border-white/10 px-5 py-3 text-sm text-[#A8A29A] transition hover:text-white disabled:opacity-50"
        >
          Cancel
        </button>
      </div>
    </form>
  );
}
