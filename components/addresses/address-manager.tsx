"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Check, MapPin, Pencil, Plus, RefreshCw, Star, Trash2, X } from "lucide-react";

type CustomerAddress = {
  id: string;
  label: string;
  recipient_name: string;
  phone: string;
  address_line: string;
  address_line2: string | null;
  city: string;
  state: string;
  country: string;
  latitude: number | null;
  longitude: number | null;
  is_default: boolean;
};

type AddressForm = {
  label: string;
  recipientName: string;
  phone: string;
  addressLine: string;
  addressLine2: string;
  city: string;
  state: string;
  country: string;
  isDefault: boolean;
};

const emptyForm: AddressForm = {
  label: "Home",
  recipientName: "",
  phone: "",
  addressLine: "",
  addressLine2: "",
  city: "",
  state: "",
  country: "",
  isDefault: false,
};

export default function AddressManager() {
  const [addresses, setAddresses] = useState<CustomerAddress[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [notice, setNotice] = useState("");
  const [formError, setFormError] = useState("");
  const [form, setForm] = useState<AddressForm>(emptyForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  const loadAddresses = useCallback(async () => {
    setLoading(true);
    setLoadError("");
    try {
      const response = await fetch("/api/addresses", { cache: "no-store" });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || "Unable to load your addresses.");
      setAddresses(result.data as CustomerAddress[]);
    } catch (error) {
      setLoadError(error instanceof Error ? error.message : "Unable to load your addresses.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => void loadAddresses(), 0);
    return () => window.clearTimeout(timer);
  }, [loadAddresses]);

  function openCreate() {
    setEditingId(null);
    setForm(emptyForm);
    setFormError("");
    setNotice("");
    setFormOpen(true);
  }

  function openEdit(address: CustomerAddress) {
    setEditingId(address.id);
    setForm({
      label: address.label,
      recipientName: address.recipient_name,
      phone: address.phone,
      addressLine: address.address_line,
      addressLine2: address.address_line2 ?? "",
      city: address.city,
      state: address.state,
      country: address.country,
      isDefault: address.is_default,
    });
    setFormError("");
    setNotice("");
    setFormOpen(true);
  }

  function updateField<K extends keyof AddressForm>(key: K, value: AddressForm[K]) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  async function submitAddress(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;
    setSaving(true);
    setFormError("");
    setNotice("");

    try {
      const response = await fetch(editingId ? `/api/addresses/${editingId}` : "/api/addresses", {
        method: editingId ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || "Unable to save this address.");
      setFormOpen(false);
      setNotice(editingId ? "Address updated." : "Address saved.");
      await loadAddresses();
    } catch (error) {
      setFormError(error instanceof Error ? error.message : "Unable to save this address.");
    } finally {
      setSaving(false);
    }
  }

  async function makeDefault(address: CustomerAddress) {
    if (busyId) return;
    setBusyId(address.id);
    setNotice("");
    setFormError("");
    try {
      const response = await fetch(`/api/addresses/${address.id}/default`, { method: "POST" });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || "Unable to change your default address.");
      setNotice(`${address.label} is now your default address.`);
      await loadAddresses();
    } catch (error) {
      setFormError(error instanceof Error ? error.message : "Unable to change your default address.");
    } finally {
      setBusyId(null);
    }
  }

  async function deleteAddress(address: CustomerAddress) {
    if (busyId || !window.confirm(`Delete your "${address.label}" address?`)) return;
    setBusyId(address.id);
    setNotice("");
    setFormError("");
    try {
      const response = await fetch(`/api/addresses/${address.id}`, { method: "DELETE" });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || "Unable to delete this address.");
      setNotice("Address deleted.");
      await loadAddresses();
    } catch (error) {
      setFormError(error instanceof Error ? error.message : "Unable to delete this address.");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-sm text-gray-400">Save delivery details for faster checkout.</p>
          <p className="mt-1 text-xs text-gray-500">Your saved addresses are private to your customer account.</p>
        </div>
        <button type="button" onClick={openCreate} className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#D4AF37] px-4 py-3 text-sm font-semibold text-[#080B12] hover:bg-[#E5C76B]">
          <Plus size={17} /> Add address
        </button>
      </div>

      {notice && <p role="status" className="rounded-xl border border-emerald-500/20 bg-emerald-500/[0.06] p-3 text-sm text-emerald-300">{notice}</p>}
      {formError && <p role="alert" className="rounded-xl border border-red-500/20 bg-red-500/[0.06] p-3 text-sm text-red-300">{formError}</p>}

      {formOpen && (
        <form onSubmit={submitAddress} className="rounded-2xl border border-[#D4AF37]/20 bg-[#0B0F18] p-4 sm:p-6">
          <div className="mb-5 flex items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold">{editingId ? "Edit address" : "Add a delivery address"}</h2>
              <p className="mt-1 text-xs text-gray-500">Fields marked required must be completed.</p>
            </div>
            <button type="button" onClick={() => setFormOpen(false)} aria-label="Close address form" className="rounded-lg p-2 text-gray-400 hover:bg-white/5"><X size={18} /></button>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Address label" value={form.label} onChange={(value) => updateField("label", value)} required placeholder="Home, Work..." />
            <Field label="Recipient full name" value={form.recipientName} onChange={(value) => updateField("recipientName", value)} required placeholder="Who will receive the delivery?" />
            <Field label="Contact number" value={form.phone} onChange={(value) => updateField("phone", value)} required placeholder="+234..." type="tel" />
            <Field label="Address line 1" value={form.addressLine} onChange={(value) => updateField("addressLine", value)} required placeholder="Street, house or building number" />
            <Field label="Address line 2 (optional)" value={form.addressLine2} onChange={(value) => updateField("addressLine2", value)} placeholder="Apartment, floor, landmark..." />
            <Field label="City / town" value={form.city} onChange={(value) => updateField("city", value)} required />
            <Field label="State" value={form.state} onChange={(value) => updateField("state", value)} required />
            <Field label="Country" value={form.country} onChange={(value) => updateField("country", value)} required />
          </div>

          <label className="mt-5 flex items-center gap-3 text-sm text-gray-300">
            <input type="checkbox" checked={form.isDefault} onChange={(event) => updateField("isDefault", event.target.checked)} className="h-4 w-4 accent-[#D4AF37]" />
            Make this my default delivery address
          </label>

          {formError && <p role="alert" className="mt-4 text-sm text-red-300">{formError}</p>}
          <div className="mt-6 flex flex-wrap gap-3">
            <button type="submit" disabled={saving} className="rounded-xl bg-[#D4AF37] px-5 py-3 text-sm font-semibold text-[#080B12] hover:bg-[#E5C76B] disabled:opacity-50">{saving ? "Saving..." : editingId ? "Save changes" : "Save address"}</button>
            <button type="button" onClick={() => setFormOpen(false)} className="rounded-xl border border-white/10 px-5 py-3 text-sm text-gray-300 hover:bg-white/5">Cancel</button>
          </div>
        </form>
      )}

      {loading ? (
        <div className="rounded-2xl border border-white/[0.08] bg-[#0B0F18] p-10 text-center text-sm text-gray-400">Loading your saved addresses...</div>
      ) : loadError ? (
        <div className="rounded-2xl border border-red-500/20 bg-[#0B0F18] p-8 text-center">
          <p role="alert" className="text-sm text-red-300">{loadError}</p>
          <button type="button" onClick={() => void loadAddresses()} className="mt-4 inline-flex items-center gap-2 rounded-xl border border-white/10 px-4 py-2 text-sm"><RefreshCw size={15} /> Try again</button>
        </div>
      ) : addresses.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-white/10 bg-[#0B0F18] px-5 py-14 text-center">
          <MapPin size={30} className="mx-auto text-[#E5C76B]" />
          <h2 className="mt-4 text-lg font-semibold">No saved addresses yet</h2>
          <p className="mt-2 text-sm text-gray-400">Add a delivery address and it will be ready when checkout is available.</p>
          <button type="button" onClick={openCreate} className="mt-5 rounded-xl bg-[#D4AF37] px-5 py-3 text-sm font-semibold text-[#080B12]">Add your first address</button>
        </div>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {addresses.map((address) => (
            <article key={address.id} className="rounded-2xl border border-white/[0.08] bg-[#0B0F18] p-5">
              <div className="flex items-start justify-between gap-3">
                <div className="flex min-w-0 items-center gap-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#D4AF37]/10 text-[#E5C76B]"><MapPin size={19} /></span>
                  <div className="min-w-0">
                    <h3 className="truncate font-semibold">{address.label}</h3>
                    <p className="mt-0.5 text-xs text-gray-500">{address.is_default ? "Default delivery address" : "Saved address"}</p>
                  </div>
                </div>
                {address.is_default && <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-[#D4AF37]/20 bg-[#D4AF37]/10 px-2.5 py-1 text-[11px] font-medium text-[#E5C76B]"><Star size={12} /> Default</span>}
              </div>
              <div className="mt-4 space-y-1 text-sm text-gray-300">
                <p className="font-medium text-[#F5F1E8]">{address.recipient_name}</p>
                <p>{address.phone}</p>
                <p>{address.address_line}</p>
                {address.address_line2 && <p>{address.address_line2}</p>}
                <p>{address.city}, {address.state}, {address.country}</p>
              </div>
              <div className="mt-5 flex flex-wrap gap-2 border-t border-white/[0.07] pt-4">
                <button type="button" disabled={busyId === address.id} onClick={() => openEdit(address)} className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 px-3 py-2 text-xs text-gray-300 hover:bg-white/5 disabled:opacity-50"><Pencil size={13} /> Edit</button>
                {!address.is_default && <button type="button" disabled={busyId === address.id} onClick={() => void makeDefault(address)} className="inline-flex items-center gap-1.5 rounded-lg border border-[#D4AF37]/20 px-3 py-2 text-xs text-[#E5C76B] hover:bg-[#D4AF37]/10 disabled:opacity-50"><Check size={13} /> Make default</button>}
                <button type="button" disabled={busyId === address.id} onClick={() => void deleteAddress(address)} className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs text-red-300 hover:bg-red-500/10 disabled:opacity-50"><Trash2 size={13} /> Delete</button>
                {busyId === address.id && <span className="self-center text-xs text-gray-500">Saving...</span>}
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

function Field({
  label,
  value,
  onChange,
  required = false,
  placeholder,
  type = "text",
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  required?: boolean;
  placeholder?: string;
  type?: "text" | "tel";
}) {
  return (
    <label className="block text-sm text-gray-300">
      <span className="mb-2 block">{label}{required && <span className="ml-1 text-[#E5C76B]">*</span>}</span>
      <input
        type={type}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        required={required}
        placeholder={placeholder}
        maxLength={type === "tel" ? 24 : 200}
        autoComplete="off"
        className="w-full rounded-xl border border-white/10 bg-[#080B12] px-3.5 py-3 text-sm text-white outline-none placeholder:text-gray-600 focus:border-[#D4AF37]/50"
      />
    </label>
  );
}
