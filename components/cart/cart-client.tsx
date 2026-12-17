"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { Minus, Plus, ShoppingBag, Trash2, RefreshCw, Store } from "lucide-react";

type CartItem = {
  id: string;
  productId: string;
  quantity: number;
  available: boolean;
  availabilityMessage: string | null;
  product: {
    id: string;
    name: string;
    slug: string;
    price: number;
    currency: string;
    stockQuantity: number;
    imageUrl: string | null;
    store: { id: string; name: string; slug: string } | null;
  } | null;
};

type CartGroup = {
  key: string;
  vendor: { id: string; name: string; slug: string } | null;
  items: CartItem[];
  subtotal: number;
  canCheckout: boolean;
};

type CartData = {
  id: string | null;
  items: CartItem[];
  groups: CartGroup[];
  itemCount: number;
  subtotal: number;
  unavailableCount: number;
};

const formatPrice = (value: number, currency = "NGN") =>
  new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency,
    maximumFractionDigits: 2,
  }).format(value);

export default function CartClient() {
  const [cart, setCart] = useState<CartData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busyItem, setBusyItem] = useState<string | null>(null);
  const [notice, setNotice] = useState("");

  const loadCart = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/cart", { cache: "no-store" });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || "Unable to load your cart.");
      setCart(result.data as CartData);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load your cart.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadCart();
    }, 0);

    return () => window.clearTimeout(timer);
  }, [loadCart]);

  async function updateItem(item: CartItem, quantity: number) {
    if (busyItem) return;
    setBusyItem(item.id);
    setError("");
    setNotice("");
    try {
      const response = await fetch(`/api/cart/items/${item.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ quantity }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || "Unable to update this item.");
      setNotice("Cart updated.");
      await loadCart();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to update this item.");
    } finally {
      setBusyItem(null);
    }
  }

  async function removeItem(item: CartItem) {
    if (busyItem) return;
    setBusyItem(item.id);
    setError("");
    setNotice("");
    try {
      const response = await fetch(`/api/cart/items/${item.id}`, { method: "DELETE" });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || "Unable to remove this item.");
      setNotice("Item removed from your cart.");
      await loadCart();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to remove this item.");
    } finally {
      setBusyItem(null);
    }
  }

  if (loading && !cart) {
    return <div className="rounded-3xl border border-white/[0.08] bg-[#0B0F18] p-10 text-center text-sm text-gray-400">Loading your cart...</div>;
  }

  if (error && !cart) {
    return (
      <div className="rounded-3xl border border-red-500/20 bg-[#0B0F18] p-8 text-center">
        <p role="alert" className="text-sm text-red-300">{error}</p>
        <button onClick={() => void loadCart()} className="mt-4 inline-flex items-center gap-2 rounded-xl border border-white/10 px-4 py-2 text-sm text-gray-200"><RefreshCw size={15} /> Try again</button>
      </div>
    );
  }

  if (!cart || cart.items.length === 0) {
    return (
      <div className="rounded-3xl border border-dashed border-white/10 bg-[#0B0F18] px-5 py-14 text-center">
        <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-[#D4AF37]/10 text-[#E5C76B]"><ShoppingBag size={30} /></span>
        <h2 className="mt-5 text-xl font-semibold text-[#F5F1E8]">Your cart is empty</h2>
        <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-gray-400">Explore Verivo and add products you would like to buy. Your cart will be saved to your account.</p>
        <Link href="/products" className="mt-6 inline-flex rounded-xl bg-[#D4AF37] px-5 py-3 text-sm font-semibold text-[#080B12] hover:bg-[#E5C76B]">Explore products</Link>
      </div>
    );
  }

  return (
    <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
      <div className="space-y-5">
        {error && <p role="alert" className="rounded-xl border border-red-500/20 bg-red-500/[0.06] p-3 text-sm text-red-300">{error}</p>}
        {notice && <p role="status" className="rounded-xl border border-emerald-500/20 bg-emerald-500/[0.06] p-3 text-sm text-emerald-300">{notice}</p>}
        {cart.groups.map((group) => (
          <section key={group.key} className="overflow-hidden rounded-2xl border border-white/[0.08] bg-[#0B0F18]">
            <header className="flex items-center justify-between gap-3 border-b border-white/[0.07] px-4 py-4 sm:px-5">
              <div className="flex min-w-0 items-center gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#D4AF37]/10 text-[#E5C76B]"><Store size={18} /></span>
                <div className="min-w-0">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-gray-500">Vendor group</p>
                  {group.vendor ? <Link href={`/stores/${group.vendor.slug}`} className="block truncate text-sm font-semibold text-[#F5F1E8] hover:text-[#E5C76B]">{group.vendor.name}</Link> : <p className="text-sm font-semibold text-gray-300">Unavailable seller</p>}
                </div>
              </div>
              <span className="shrink-0 text-xs text-gray-500">{group.items.length} {group.items.length === 1 ? "item" : "items"}</span>
            </header>

            <div className="divide-y divide-white/[0.06]">
              {group.items.map((item) => (
                <article key={item.id} className="flex gap-3 p-4 sm:gap-4 sm:p-5">
                  <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-[#111722] sm:h-24 sm:w-24">
                    {item.product?.imageUrl ? <Image src={item.product.imageUrl} alt={item.product.name} fill unoptimized sizes="96px" className="object-cover" /> : <div className="flex h-full items-center justify-center text-xs text-gray-600">No image</div>}
                  </div>
                  <div className="min-w-0 flex-1">
                    {item.product ? <Link href={`/products/${item.product.slug}`} className="line-clamp-2 text-sm font-semibold text-[#F5F1E8] hover:text-[#E5C76B]">{item.product.name}</Link> : <p className="text-sm font-semibold text-gray-300">Unavailable product</p>}
                    {item.product && <p className="mt-1 text-sm font-bold text-[#E5C76B]">{formatPrice(item.product.price, item.product.currency)}</p>}
                    {!item.available && <p className="mt-2 text-xs text-red-300">{item.availabilityMessage || "This item cannot proceed to checkout."}</p>}
                    <div className="mt-3 flex flex-wrap items-center gap-2">
                      <div className="inline-flex items-center rounded-lg border border-white/10">
                        <button type="button" aria-label="Decrease quantity" disabled={busyItem === item.id || item.quantity <= 1} onClick={() => void updateItem(item, item.quantity - 1)} className="flex h-8 w-8 items-center justify-center text-gray-300 hover:bg-white/5 disabled:opacity-30"><Minus size={14} /></button>
                        <span aria-label="Quantity" className="min-w-8 text-center text-xs tabular-nums text-white">{item.quantity}</span>
                        <button type="button" aria-label="Increase quantity" disabled={busyItem === item.id || !item.available || !item.product || item.quantity >= item.product.stockQuantity} onClick={() => void updateItem(item, item.quantity + 1)} className="flex h-8 w-8 items-center justify-center text-gray-300 hover:bg-white/5 disabled:opacity-30"><Plus size={14} /></button>
                      </div>
                      <button type="button" disabled={busyItem === item.id} onClick={() => void removeItem(item)} className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-xs text-gray-400 hover:bg-red-500/10 hover:text-red-300 disabled:opacity-40"><Trash2 size={13} /> Remove</button>
                      {busyItem === item.id && <span className="text-xs text-gray-500">Saving...</span>}
                    </div>
                  </div>
                  <div className="hidden shrink-0 text-right sm:block">
                    {item.product && <p className="text-sm font-semibold text-[#F5F1E8]">{formatPrice(item.product.price * item.quantity, item.product.currency)}</p>}
                    <p className="mt-1 text-xs text-gray-500">Current price</p>
                  </div>
                </article>
              ))}
            </div>
            <footer className="flex justify-between gap-3 border-t border-white/[0.07] px-4 py-4 sm:px-5">
              <span className="text-xs text-gray-400">Vendor subtotal · available items</span>
              <span className="text-sm font-semibold text-[#E5C76B]">{formatPrice(group.subtotal)}</span>
            </footer>
          </section>
        ))}
        <p className="text-xs leading-5 text-gray-500">Products from different vendors are grouped separately. Each vendor group is intended to become its own checkout and order; checkout and payment processing are not part of this cart build.</p>
      </div>

      <aside className="rounded-2xl border border-white/[0.08] bg-[#0B0F18] p-5 xl:sticky xl:top-24">
        <h2 className="text-base font-semibold text-[#F5F1E8]">Cart summary</h2>
        <div className="mt-5 flex justify-between text-sm text-gray-400"><span>Items</span><span>{cart.itemCount}</span></div>
        <div className="mt-3 flex justify-between text-sm text-gray-400"><span>Vendor groups</span><span>{cart.groups.length}</span></div>
        <div className="mt-3 flex justify-between text-sm text-gray-400"><span>Unavailable items</span><span className={cart.unavailableCount ? "text-red-300" : "text-gray-300"}>{cart.unavailableCount}</span></div>
        <div className="my-5 border-t border-white/[0.08]" />
        <div className="flex items-end justify-between gap-3"><span className="text-sm text-gray-300">Available subtotal</span><span className="text-xl font-bold text-[#E5C76B]">{formatPrice(cart.subtotal)}</span></div>
        <p className="mt-2 text-xs leading-5 text-gray-500">Prices are read from the current catalogue. Delivery fees and checkout totals are calculated later.</p>
        <Link href="/products" className="mt-6 flex w-full items-center justify-center rounded-xl border border-[#D4AF37]/40 px-4 py-3 text-sm font-semibold text-[#E5C76B] hover:bg-[#D4AF37]/10">Continue shopping</Link>
      </aside>
    </div>
  );
}
