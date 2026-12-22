"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu } from "lucide-react";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";

const links = [
  { label: "Home", href: "/" },
  { label: "Shop", href: "/products" },
  { label: "Sell on Verivo", href: "/vendor/onboarding" },
  { label: "Sign in", href: "/login" },
  { label: "Create account", href: "/register", prominent: true },
] as const;

export function isStorefrontRouteActive(pathname: string, href: string) {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

export default function StorefrontHeader() {
  const pathname = usePathname();

  return (
    <header className="sticky top-0 z-50 border-b border-[#292621]/90 bg-[#0b1120]/90 shadow-[0_8px_30px_rgba(0,0,0,0.12)] backdrop-blur-2xl">
      <div className="mx-auto flex h-[4.5rem] max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link
          href="/"
          aria-label="Verivo home"
          aria-current={pathname === "/" ? "page" : undefined}
          className="inline-flex items-center"
        >
          <Image
            src="/images/verivo-logo.jpg"
            alt="Verivo"
            width={42}
            height={64}
            priority
            className="h-14 w-auto object-contain"
          />
        </Link>

        <nav aria-label="Main navigation" className="hidden items-center gap-8 md:flex">
          {links.slice(0, 3).map((link) => {
            const active = isStorefrontRouteActive(pathname, link.href);
            return (
              <Link
                key={link.href}
                href={link.href}
                aria-current={active ? "page" : undefined}
                className={`text-sm transition ${active ? "font-semibold text-[#E5C76B]" : "text-[#A8A29A] hover:text-[#F5F1E8]"}`}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        <div className="hidden items-center gap-3 md:flex">
          {links.slice(3).reverse().map((link) => {
            const active = isStorefrontRouteActive(pathname, link.href);
            return (
              <Link
                key={link.href}
                href={link.href}
                aria-current={active ? "page" : undefined}
                className={"prominent" in link && link.prominent
                  ? `rounded-full px-4 py-2 text-sm font-semibold transition ${active ? "bg-[#E5C76B] text-[#0b1120]" : "bg-[#D4AF37] text-[#0b1120] hover:bg-[#B8962E]"}`
                  : `rounded-full px-4 py-2 text-sm font-medium transition ${active ? "text-[#E5C76B]" : "text-[#F5F1E8] hover:text-[#E5C76B]"}`}
              >
                {link.label}
              </Link>
            );
          })}
        </div>

        <Sheet>
          <SheetTrigger
            aria-label="Open navigation menu"
            className="inline-flex size-10 items-center justify-center rounded-xl border border-[#292621] text-[#F5F1E8] transition hover:border-[#E5C76B]/50 hover:text-[#E5C76B] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37] md:hidden"
          >
            <Menu size={21} aria-hidden="true" />
          </SheetTrigger>
          <SheetContent
            side="right"
            className="w-[min(86vw,340px)] border-[#292621] bg-[#0b1120] text-[#F5F1E8]"
          >
            <SheetHeader>
              <SheetTitle className="text-left text-2xl font-extrabold tracking-tight text-[#F5F1E8]">
                Veri<span className="text-[#E5C76B]">vo</span>
              </SheetTitle>
              <p className="text-left text-sm text-[#A8A29A]">
                A marketplace built on trust.
              </p>
            </SheetHeader>
            <nav aria-label="Mobile navigation" className="mt-5 flex flex-col gap-2 px-4">
              {links.map((link) => {
                const active = isStorefrontRouteActive(pathname, link.href);
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    aria-current={active ? "page" : undefined}
                    className={"prominent" in link && link.prominent
                      ? "mt-2 rounded-xl bg-[#D4AF37] px-4 py-3 text-sm font-semibold text-[#0b1120] transition hover:bg-[#B8962E]"
                      : `rounded-xl px-4 py-3 text-sm font-medium transition ${active ? "bg-[#D4AF37]/10 text-[#E5C76B]" : "text-[#C8C2B8] hover:bg-white/[0.05] hover:text-[#E5C76B]"}`}
                  >
                    {link.label}
                  </Link>
                );
              })}
            </nav>
          </SheetContent>
        </Sheet>
      </div>
    </header>
  );
}
