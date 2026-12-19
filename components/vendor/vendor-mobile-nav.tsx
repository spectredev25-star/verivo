"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { isVendorNavigationActive, vendorNavigation } from "@/components/vendor/vendor-navigation";

export default function VendorMobileNav() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Vendor navigation"
      className="sticky top-0 z-40 border-b border-white/[0.08] bg-[#0D121C]/95 px-3 py-2 backdrop-blur-lg lg:hidden"
    >
      <div className="mx-auto flex max-w-full items-center gap-1 overflow-x-auto">
        {vendorNavigation.map(({ label, href, icon: Icon }) => {
          const active = isVendorNavigationActive(pathname, href);
          return (
            <Link
              key={href}
              href={href}
              aria-current={active ? "page" : undefined}
              className={`inline-flex min-h-11 shrink-0 items-center gap-2 rounded-xl px-3 text-xs font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37] ${
                active
                  ? "border border-[#D4AF37]/25 bg-[#D4AF37]/10 text-[#E5C76B]"
                  : "text-[#A8A29A] hover:bg-white/[0.05] hover:text-white"
              }`}
            >
              <Icon size={16} aria-hidden="true" />
              {label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}