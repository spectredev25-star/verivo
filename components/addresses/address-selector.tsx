"use client";

import { useCallback, useEffect, useState } from "react";
import { Check, MapPin, RefreshCw } from "lucide-react";

export type SelectableCustomerAddress = {
  id: string;
  label: string;
  recipient_name: string;
  phone: string;
  address_line: string;
  address_line2: string | null;
  city: string;
  state: string;
  country: string;
  is_default: boolean;
};

export default function AddressSelector({
  selectedAddressId,
  onSelect,
}: {
  selectedAddressId: string | null;
  onSelect: (address: SelectableCustomerAddress) => void;
}) {
  const [addresses, setAddresses] = useState<SelectableCustomerAddress[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/addresses", { cache: "no-store" });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || "Unable to load delivery addresses.");
      setAddresses(result.data as SelectableCustomerAddress[]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load delivery addresses.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(timer);
  }, [load]);

  if (loading) return <p className="text-sm text-gray-400">Loading delivery addresses...</p>;
  if (error) {
    return <div className="rounded-xl border border-red-500/20 p-4"><p role="alert" className="text-sm text-red-300">{error}</p><button type="button" onClick={() => void load()} className="mt-3 inline-flex items-center gap-2 text-sm text-gray-300"><RefreshCw size={14} /> Retry</button></div>;
  }
  if (addresses.length === 0) return <p className="text-sm text-gray-400">No saved delivery addresses. Add one from your Addresses page.</p>;

  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {addresses.map((address) => {
        const selected = selectedAddressId === address.id;
        return (
          <button
            key={address.id}
            type="button"
            aria-pressed={selected}
            onClick={() => onSelect(address)}
            className={`rounded-xl border p-4 text-left transition ${selected ? "border-[#D4AF37] bg-[#D4AF37]/10" : "border-white/10 bg-[#0B0F18] hover:border-white/20"}`}
          >
            <span className="flex items-center justify-between gap-3">
              <span className="flex items-center gap-2 font-semibold text-[#F5F1E8]"><MapPin size={16} className="text-[#E5C76B]" /> {address.label}</span>
              {selected && <Check size={17} className="text-[#E5C76B]" />}
              {!selected && address.is_default && <span className="text-[11px] text-[#E5C76B]">Default</span>}
            </span>
            <span className="mt-3 block text-sm text-gray-300">{address.recipient_name} · {address.phone}</span>
            <span className="mt-1 block text-xs leading-5 text-gray-400">{address.address_line}{address.address_line2 ? `, ${address.address_line2}` : ""}, {address.city}, {address.state}, {address.country}</span>
          </button>
        );
      })}
    </div>
  );
}
