"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowUpRight, LayoutDashboard, Menu, Package, PackagePlus, ShieldCheck, Store, X } from "lucide-react";
import { isVendorNavigationActive, vendorNavigation } from "@/components/vendor/vendor-navigation";

export default function VendorDashboardNavigation() {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <>
      {mobileOpen && (
        <button type="button" aria-label="Close vendor navigation overlay" onClick={() => setMobileOpen(false)} className="fixed inset-0 z-40 bg-black/70 lg:hidden" />
      )}
      <aside className={`fixed inset-y-0 left-0 z-50 flex w-[260px] flex-col border-r border-white/[0.07] bg-[#0D121C] p-5 transition-transform duration-300 lg:translate-x-0 ${mobileOpen ? "translate-x-0" : "-translate-x-full"}`}>
        <div className="flex h-[56px] items-center justify-between px-2">
          <Link href="/vendor/dashboard" onClick={() => setMobileOpen(false)} className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#D4AF37] text-[#080B12]"><span className="text-lg font-black">V</span></span>
            <span><span className="block text-lg font-bold">Verivo</span><span className="text-[10px] uppercase tracking-[0.18em] text-[#858A95]">Seller workspace</span></span>
          </Link>
          <button type="button" aria-label="Close navigation" onClick={() => setMobileOpen(false)} className="rounded-lg p-2 text-[#A8A29A] hover:bg-white/10 lg:hidden"><X size={20} /></button>
        </div>
        <p className="mb-3 mt-10 px-3 text-[10px] font-semibold uppercase tracking-[0.18em] text-[#626977]">Workspace</p>
        <nav aria-label="Vendor dashboard navigation" className="flex-1 space-y-1 overflow-y-auto">
          {vendorNavigation.map(({ label, href, icon: Icon }) => {
            const active = isVendorNavigationActive(pathname, href);
            return (
              <Link key={href} href={href} onClick={() => setMobileOpen(false)} aria-current={active ? "page" : undefined} className={`flex items-center gap-3 rounded-xl px-3 py-3 text-sm transition ${active ? "border border-[#D4AF37]/20 bg-[#D4AF37]/10 text-[#E5C76B]" : "text-[#A8A29A] hover:bg-white/[0.04] hover:text-white"}`}>
                <Icon size={18} aria-hidden="true" />{label}
              </Link>
            );
          })}
        </nav>
        <div className="mt-auto rounded-2xl border border-white/[0.07] bg-[#080B12] p-4">
          <p className="text-sm font-medium">Store workspace</p>
          <p className="mt-2 text-xs leading-5 text-[#858A95]">Manage your catalogue, verification and public storefront.</p>
          <Link href="/" onClick={() => setMobileOpen(false)} className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-[#E5C76B]">Visit marketplace <ArrowUpRight size={13} /></Link>
        </div>
      </aside>
      <header className="sticky top-0 z-30 flex h-[68px] items-center gap-4 border-b border-white/[0.07] bg-[#080B12]/95 px-4 backdrop-blur-xl lg:hidden">
        <button type="button" aria-label="Open vendor navigation" onClick={() => setMobileOpen(true)} className="rounded-lg border border-white/10 p-2 text-[#A8A29A] hover:bg-white/10"><Menu size={21} /></button>
        <span className="text-sm font-semibold text-[#F5F1E8]">Vendor workspace</span>
      </header>
    </>
  );
}