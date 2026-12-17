"use client";

import Link from "next/link";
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
  { label: "Discover", href: "/products" },
  { label: "Create account", href: "/register", prominent: true },
  { label: "Sign in", href: "/login" },
  { label: "Sell on Verivo", href: "/vendor/onboarding" },
];

export default function StorefrontHeader() {
  return (
    <header className="sticky top-0 z-50 border-b border-[#292621] bg-[#0b1120]/95 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link
          href="/"
          aria-label="Verivo home"
          className="text-2xl font-extrabold tracking-tight text-[#E5C76B]"
        >
          Verivo
        </Link>

        <nav aria-label="Main navigation" className="hidden items-center gap-7 md:flex">
          {links.slice(0, 3).map((link) => (
            <Link
              key={link.label}
              href={link.href}
              className="text-sm text-[#A8A29A] transition hover:text-[#F5F1E8]"
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="hidden items-center gap-3 md:flex">
          <Link
            href="/login"
            className="rounded-full px-4 py-2 text-sm font-medium text-[#F5F1E8] transition hover:text-[#E5C76B]"
          >
            Sign in
          </Link>
          <Link
            href="/register"
            className="rounded-full bg-[#D4AF37] px-4 py-2 text-sm font-semibold text-[#0b1120] transition hover:bg-[#B8962E]"
          >
            Create account
          </Link>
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
              <SheetTitle className="text-left text-2xl font-extrabold tracking-tight text-[#E5C76B]">
                Verivo
              </SheetTitle>
              <p className="text-left text-sm text-[#A8A29A]">
                Discover trusted local stores.
              </p>
            </SheetHeader>
            <nav aria-label="Mobile navigation" className="mt-5 flex flex-col gap-2 px-4">
              {links.map((link) => (
                <Link
                  key={link.label}
                  href={link.href}
                  className={link.prominent
                    ? "mt-2 rounded-xl bg-[#D4AF37] px-4 py-3 text-sm font-semibold text-[#0b1120] transition hover:bg-[#B8962E]"
                    : "rounded-xl px-4 py-3 text-sm font-medium text-[#C8C2B8] transition hover:bg-white/[0.05] hover:text-[#E5C76B]"}
                >
                  {link.label}
                </Link>
              ))}
            </nav>
          </SheetContent>
        </Sheet>
      </div>
    </header>
  );
}
