"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowUpRight } from "lucide-react";
import { isVendorNavigationActive, vendorNavigation } from "@/components/vendor/vendor-navigation";

export default function VendorDashboardSidebar({
  totalProducts,
}: {
  totalProducts: number;
}) {
  const pathname = usePathname();

  return (
    <aside className="hidden w-64 shrink-0 border-r border-white/[0.07] bg-[#0D121C] p-5 lg:flex lg:flex-col">
      <Link href="/vendor/dashboard" className="flex items-center gap-3 px-2 py-3">
        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#D4AF37] text-[#080B12]">
          <span className="text-lg font-black">V</span>
        </span>
        <span>
          <span className="block text-lg font-bold">Verivo</span>
          <span className="text-[10px] uppercase tracking-[0.18em] text-[#858A95]">Seller workspace</span>
        </span>
      </Link>
      <p className="mb-3 mt-10 px-3 text-[10px] font-semibold uppercase tracking-[0.18em] text-[#626977]">Workspace</p>
      <nav aria-label="Vendor dashboard navigation" className="space-y-1">
        {vendorNavigation.map(({ label, href, icon: Icon }) => {
          const active = isVendorNavigationActive(pathname, href);
          return (
            <Link
              key={href}
              href={href}
              aria-current={active ? "page" : undefined}
              className={`flex items-center gap-3 rounded-xl px-3 py-3 text-sm transition ${
                active
                  ? "border border-[#D4AF37]/20 bg-[#D4AF37]/10 text-[#E5C76B]"
                  : "text-[#A8A29A] hover:bg-white/[0.04] hover:text-white"
              }`}
            >
              <Icon size={17} />
              {label}
              {href === "/vendor/dashboard/products" && (
                <span className="ml-auto rounded-md bg-white/[0.06] px-2 py-0.5 text-[10px]">{totalProducts}</span>
              )}
            </Link>
          );
        })}
      </nav>
      <div className="mt-auto rounded-2xl border border-white/[0.07] bg-[#080B12] p-4">
        <p className="text-sm font-medium">Store workspace</p>
        <p className="mt-2 text-xs leading-5 text-[#858A95]">Manage your catalogue, verification and public storefront.</p>
        <Link href="/" className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-[#E5C76B]">
          Visit marketplace <ArrowUpRight size={13} />
        </Link>
      </div>
    </aside>
  );
}