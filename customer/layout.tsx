import Link from "next/link";
import type { ReactNode } from "react";

export default function CustomerLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen bg-[#0b1120] text-[#F5F1E8]">
      <header className="border-b border-[#292621] bg-[#0b1120]/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 sm:px-6 lg:px-8">
          <Link href="/" className="text-2xl font-bold tracking-tight text-[#E5C76B]">
            Verivo
          </Link>

          <nav className="flex items-center gap-6 text-sm text-[#A8A29A]">
            <Link href="/customer/dashboard" className="transition hover:text-[#F5F1E8]">Dashboard</Link>
            <Link href="/customer/cart" className="transition hover:text-[#F5F1E8]">Cart</Link>
            <Link href="/products" className="transition hover:text-[#F5F1E8]">Shop</Link>
          </nav>
        </div>
      </header>

      <main>{children}</main>
    </div>
  );
}
