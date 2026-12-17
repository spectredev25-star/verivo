"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ShoppingCart, CheckCircle2 } from "lucide-react";

export default function AddToCartButton({
  productId,
  stockQuantity,
}: {
  productId: string;
  stockQuantity: number;
}) {
  const router = useRouter();
  const [adding, setAdding] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function addToCart() {
    if (adding) return;
    setAdding(true);
    setMessage("");
    setError("");

    try {
      const response = await fetch("/api/cart", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productId, quantity: 1 }),
      });
      const result = await response.json().catch(() => ({}));

      if (response.status === 401) {
        router.push(`/login?next=${encodeURIComponent(window.location.pathname)}`);
        return;
      }

      if (!response.ok) {
        setError(result.error || "Unable to add this product to your cart.");
        return;
      }

      setMessage("Added to your cart.");
      router.refresh();
    } catch {
      setError("A network error occurred. Please try again.");
    } finally {
      setAdding(false);
    }
  }

  return (
    <div className="flex min-w-0 flex-col gap-2">
      <button
        type="button"
        onClick={addToCart}
        disabled={adding || stockQuantity < 1}
        className="inline-flex items-center justify-center gap-2 rounded-full bg-[#D4AF37] px-5 py-3 text-sm font-semibold text-[#0b1120] transition hover:bg-[#E5C76B] disabled:cursor-not-allowed disabled:opacity-50"
      >
        {message ? <CheckCircle2 size={17} /> : <ShoppingCart size={17} />}
        {adding ? "Adding..." : message ? "Added to cart" : "Add to cart"}
      </button>
      {message && <p role="status" className="text-xs text-emerald-400">{message} <Link className="underline" href="/cart">View cart</Link></p>}
      {error && <p role="alert" className="text-xs text-red-400">{error}</p>}
    </div>
  );
}
