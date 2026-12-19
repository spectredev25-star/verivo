
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Store,
  MapPin,
  ShoppingBag,
  ShoppingCart,
} from "lucide-react";

const navigation = [
  { label: "Dashboard", href: "/customer/dashboard", icon: LayoutDashboard },
  { label: "Shop", href: "/products", icon: Store },
  { label: "Cart", href: "/cart", icon: ShoppingCart },
  { label: "Addresses", href: "/addresses", icon: MapPin },
];

const secondaryNavigation: typeof navigation = [];

const secondaryNavigation = [
  { label: "Support", href: "/support", icon: Headset },
  { label: "Settings", href: "/settings", icon: Settings },
];

export default function CustomerSidebar() {
  const pathname = usePathname();

  function renderLink(item: (typeof navigation)[number]) {
    const active =
      pathname === item.href ||
      (item.href !== "/customer/dashboard" && pathname.startsWith(`${item.href}/`));

    const Icon = item.icon;

    return (
      <Link
        key={item.href}
        href={item.href}
        aria-label={item.label}
        aria-current={active ? "page" : undefined}
        className={`group relative flex h-11 w-11 items-center justify-center rounded-xl transition-colors ${
          active
            ? "bg-[#D4AF37] text-[#0B1120]"
            : "text-[#A8A29A] hover:bg-[#1C2434] hover:text-[#E5C76B]"
        }`}
      >
        <Icon size={20} strokeWidth={1.8} />

        <span className="pointer-events-none absolute left-14 z-50 whitespace-nowrap rounded-lg border border-[#303747] bg-[#111827] px-3 py-2 text-sm font-medium text-[#F5F1E8] opacity-0 shadow-xl transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
          {item.label}
        </span>
      </Link>
    );
  }

  return (
    <aside className="fixed inset-y-0 left-0 z-40 hidden w-[76px] flex-col items-center border-r border-white/[0.08] bg-[#0B1120] py-5 lg:flex">
      <Link
        href="/customer/dashboard"
        aria-label="Verivo dashboard"
        className="mb-10 flex h-11 w-11 items-center justify-center rounded-xl bg-[#D4AF37] text-[#0B1120]"
      >
        <ShoppingBag size={23} />
      </Link>

      <nav aria-label="Customer navigation" className="flex flex-1 flex-col gap-3">
        {navigation.map(renderLink)}
      </nav>

      <div className="flex flex-col gap-3">
        {secondaryNavigation.map(renderLink)}
      </div>
    </aside>
  );
}
