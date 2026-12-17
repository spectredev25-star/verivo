
"use client";

import { FormEvent, useState } from "react";
import type { ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

type ProductStatus = "draft" | "active" | "archived";

type Product = {
  id: string;
  name: string;
  description: string | null;
  price: number;
  stock_quantity: number;
  category_id: string | null;
  status: ProductStatus;
};

type Category = {
  id: string;
  name: string;
  slug: string;
};

type EditProductFormProps = {
  product: Product;
  categories: Category[];
  storeIsActive: boolean;
  imageUploader: ReactNode;
};

const inputClassName =
  "mt-2 w-full rounded-xl border border-white/10 bg-[#090909] px-4 py-3 text-sm text-white outline-none transition placeholder:text-zinc-600 focus:border-amber-400/60 focus:ring-2 focus:ring-amber-400/10 disabled:cursor-not-allowed disabled:opacity-50";

const labelClassName = "text-sm font-medium text-zinc-200";

export default function EditProductForm({
  product,
  categories,
  storeIsActive,
  imageUploader,
}: EditProductFormProps) {
  const router = useRouter();

  const [name, setName] = useState(product.name);
  const [description, setDescription] = useState(
    product.description ?? ""
  );
  const [price, setPrice] = useState(String(product.price));
  const [stockQuantity, setStockQuantity] = useState(
    String(product.stock_quantity)
  );
  const [categoryId, setCategoryId] = useState(
    product.category_id ?? ""
  );
  const [status, setStatus] = useState<ProductStatus>(
    product.status
  );

  const [errorMessage, setErrorMessage] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage("");

    const trimmedName = name.trim();
    const trimmedDescription = description.trim();
    const parsedPrice = Number(price);
    const parsedStock = Number(stockQuantity);

    if (trimmedName.length < 2 || trimmedName.length > 150) {
      setErrorMessage(
        "Product name must be between 2 and 150 characters."
      );
      return;
    }

    if (trimmedDescription.length > 5000) {
      setErrorMessage("Description cannot exceed 5000 characters.");
      return;
    }

    if (!Number.isFinite(parsedPrice) || parsedPrice <= 0) {
      setErrorMessage("Enter a valid price greater than zero.");
      return;
    }

    if (
      stockQuantity.trim() === "" ||
      !Number.isInteger(parsedStock) ||
      parsedStock < 0
    ) {
      setErrorMessage(
        "Stock quantity must be a non-negative whole number."
      );
      return;
    }

    setIsSaving(true);

    try {
      const updatePayload: Record<string, unknown> = {
        name: trimmedName,
        description: trimmedDescription || null,
        price: parsedPrice,
        category_id: categoryId || null,
        status,
      };

      // Reservations update the available-stock mirror while this form may be open.
      // Do not write the stale initial value when the vendor did not edit stock.
      if (parsedStock !== product.stock_quantity) {
        updatePayload.stock_quantity = parsedStock;
      }

      const response = await fetch(
        `/api/vendor/products/${product.id}`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(updatePayload),
        }
      );

      const result: {
        message?: string;
        error?: string;
        product?: Product;
      } = await response.json();

      if (!response.ok) {
        throw new Error(
          result.error || "Unable to update this product."
        );
      }

      router.push("/vendor/dashboard/products");
      router.refresh();
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Something went wrong while updating the product."
      );
    } finally {
      setIsSaving(false);
    }
  }

  const formDisabled = !storeIsActive || isSaving;

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {errorMessage && (
        <div
          role="alert"
          className="rounded-xl border border-red-500/20 bg-red-500/5 px-4 py-3 text-sm text-red-300"
        >
          {errorMessage}
        </div>
      )}

      <div>
        <label htmlFor="product-name" className={labelClassName}>
          Product name <span className="text-amber-400">*</span>
        </label>

        <input
          id="product-name"
          name="name"
          type="text"
          value={name}
          onChange={(event) => setName(event.target.value)}
          minLength={2}
          maxLength={150}
          placeholder="e.g. Heritage Rice Pack"
          className={inputClassName}
          required
          disabled={formDisabled}
        />
      </div>

      <div>
        <label htmlFor="product-description" className={labelClassName}>
          Description
        </label>

        <textarea
          id="product-description"
          name="description"
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          maxLength={5000}
          rows={5}
          placeholder="Describe the product and its features."
          className={`${inputClassName} resize-y`}
          disabled={formDisabled}
        />

        <p className="mt-2 text-xs text-zinc-500">
          {description.length}/5000 characters
        </p>
      </div>

      <div className="grid gap-6 sm:grid-cols-2">
        <div>
          <label htmlFor="product-price" className={labelClassName}>
            Price (₦) <span className="text-amber-400">*</span>
          </label>

          <input
            id="product-price"
            name="price"
            type="number"
            value={price}
            onChange={(event) => setPrice(event.target.value)}
            min="0.01"
            step="0.01"
            placeholder="8400"
            className={inputClassName}
            required
            disabled={formDisabled}
          />
        </div>

        <div>
          <label htmlFor="product-stock" className={labelClassName}>
            Available stock <span className="text-amber-400">*</span>
          </label>

          <input
            id="product-stock"
            name="stock_quantity"
            type="number"
            value={stockQuantity}
            onChange={(event) =>
              setStockQuantity(event.target.value)
            }
            min="0"
            step="1"
            placeholder="25"
            className={inputClassName}
            required
            disabled={formDisabled}
          />
        </div>
      </div>

      <div>
        <label htmlFor="product-category" className={labelClassName}>
          Category
        </label>

        <select
          id="product-category"
          name="category_id"
          value={categoryId}
          onChange={(event) => setCategoryId(event.target.value)}
          className={inputClassName}
          disabled={formDisabled}
        >
          <option value="">Uncategorised</option>

          {categories.map((category) => (
            <option key={category.id} value={category.id}>
              {category.name}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label htmlFor="product-status" className={labelClassName}>
          Listing status
        </label>

        <select
          id="product-status"
          name="status"
          value={status}
          onChange={(event) =>
            setStatus(event.target.value as ProductStatus)
          }
          className={inputClassName}
          disabled={formDisabled}
        >
          <option value="draft">Draft</option>
          <option value="active">Active</option>
          <option value="archived">Archived</option>
        </select>

        <p className="mt-2 text-xs leading-5 text-zinc-500">
          Draft products are not publicly listed. Active products can
          appear in the marketplace when the store is active.
          Archived products are removed from active listings.
        </p>
      </div>

      {imageUploader}

      <div className="flex flex-col-reverse gap-3 border-t border-white/10 pt-6 sm:flex-row sm:justify-end">
        <Link
          href="/vendor/dashboard/products"
          className="inline-flex min-h-11 items-center justify-center rounded-xl border border-white/10 px-5 py-3 text-sm font-medium text-zinc-300 transition hover:border-white/20 hover:bg-white/5"
        >
          Cancel
        </Link>

        <button
          type="submit"
          disabled={formDisabled}
          className="inline-flex min-h-11 items-center justify-center rounded-xl bg-amber-400 px-5 py-3 text-sm font-semibold text-black transition hover:bg-amber-300 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isSaving ? "Saving changes..." : "Save changes"}
        </button>
      </div>
    </form>
  );
}
