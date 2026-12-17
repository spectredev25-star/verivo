"use client";

import { useState, type FormEvent, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  ShoppingBag,
  Package,
  Heart,
  MapPin,
  Settings,
  Search,
  ShoppingCart,
  Bell,
  UserRound,
  LogOut,
  Menu,
  X,
  ChevronDown,
} from "lucide-react";
import { createClient } from "@/libs/supabase/client";

type CustomerShellProps = {
  children: ReactNode;
};

const navigation = [
  {
    label: "Overview",
    description: "Your shopping dashboard",
    href: "/customer/dashboard",
    icon: LayoutDashboard,
  },
  {
    label: "Shop",
    description: "Explore products",
    href: "/shop",
    icon: ShoppingBag,
  },
  {
    label: "Cart",
    description: "Your saved shopping items",
    href: "/cart",
    icon: ShoppingCart,
  },
  {
    label: "My Orders",
    description: "Track your purchases",
    href: "/orders",
    icon: Package,
  },
  {
    label: "Wishlist",
    description: "Your saved products",
    href: "/wishlist",
    icon: Heart,
  },
  {
    label: "Addresses",
    description: "Manage delivery addresses",
    href: "/addresses",
    icon: MapPin,
  },
  {
    label: "Settings",
    description: "Manage your account",
    href: "/customer/settings",
    icon: Settings,
  },
];

export default function CustomerShell({
  children,
}: CustomerShellProps) {
  const pathname = usePathname();
  const router = useRouter();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [signingOut, setSigningOut] = useState(false);

  async function handleSignOut() {
    if (signingOut) return;

    setSigningOut(true);

    try {
      const supabase = createClient();
      const { error } = await supabase.auth.signOut();

      if (error) {
        console.error("Sign out failed:", error.message);
        return;
      }

      router.replace("/login");
      router.refresh();
    } finally {
      setSigningOut(false);
    }
  }

  function handleSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const query = search.trim();

    if (!query) return;

    router.push(`/shop?search=${encodeURIComponent(query)}`);
    setMobileMenuOpen(false);
  }

  function isActive(href: string) {
    if (href === "/customer/dashboard") {
      return pathname === href;
    }

    return pathname === href || pathname.startsWith(`${href}/`);
  }

  return (
    <div className="min-h-screen bg-[#080B12] text-[#F5F1E8]">
      {/* Desktop sidebar */}
      <aside className="group fixed inset-y-0 left-0 z-40 hidden w-[76px] border-r border-white/[0.07] bg-[#0B0F18] transition-[width] duration-300 hover:w-[224px] lg:block">
        <div className="flex h-full flex-col">
          {/* Brand */}
          <Link
            href="/customer/dashboard"
            aria-label="Verivo dashboard"
            className="flex h-[76px] shrink-0 items-center gap-4 overflow-hidden border-b border-white/[0.07] px-[14px]"
          >
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#D4AF37] text-xl font-black text-[#080B12]">
              V
            </span>

            <span className="whitespace-nowrap text-lg font-semibold tracking-wide opacity-0 transition-opacity duration-200 group-hover:opacity-100">
              Verivo<span className="text-[#E5C76B]">.</span>
            </span>
          </Link>

          {/* Navigation */}
          <nav className="flex-1 space-y-2 overflow-x-hidden overflow-y-auto px-3 py-6 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            <p className="mb-4 hidden whitespace-nowrap px-3 text-[10px] font-semibold uppercase tracking-[0.2em] text-gray-500 group-hover:block">
              Your space
            </p>

            {navigation.map((item) => {
              const Icon = item.icon;
              const active = isActive(item.href);

              return (
                <div key={item.href} className="relative">
                  <Link
                    href={item.href}
                    aria-label={item.label}
                    title={item.label}
                    className={`flex h-12 items-center gap-3 overflow-hidden rounded-xl px-1.5 transition-colors ${
                      active
                        ? "bg-[#D4AF37]/10 text-[#E5C76B]"
                        : "text-gray-400 hover:bg-white/[0.05] hover:text-white"
                    }`}
                  >
                    <span
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg transition-colors ${
                        active
                          ? "bg-[#D4AF37]/15 text-[#E5C76B]"
                          : "text-gray-400 group-hover/item:text-white"
                      }`}
                    >
                      <Icon size={20} strokeWidth={1.8} />
                    </span>

                    <span className="whitespace-nowrap text-sm font-medium opacity-0 transition-opacity duration-200 group-hover:opacity-100">
                      {item.label}
                    </span>
                  </Link>

                  {/* Tooltip for collapsed sidebar */}
                  <div className="pointer-events-none absolute left-[60px] top-1/2 z-50 -translate-y-1/2 rounded-lg border border-white/10 bg-[#151B28] px-3 py-2 opacity-0 shadow-xl transition-opacity group-hover:hidden group-hover:opacity-0">
                    <p className="whitespace-nowrap text-xs font-medium text-white">
                      {item.label}
                    </p>
                    <p className="mt-1 whitespace-nowrap text-[10px] text-gray-400">
                      {item.description}
                    </p>
                  </div>
                </div>
              );
            })}
          </nav>

          {/* Sign out */}
          <div className="shrink-0 border-t border-white/[0.07] p-3">
            <button
              type="button"
              onClick={handleSignOut}
              disabled={signingOut}
              className="flex h-12 w-full items-center gap-3 overflow-hidden rounded-xl px-1.5 text-gray-400 transition hover:bg-red-500/10 hover:text-red-400 disabled:opacity-50"
            >
              <span className="flex h-9 w-9 shrink-0 items-center justify-center">
                <LogOut size={19} />
              </span>

              <span className="whitespace-nowrap text-sm opacity-0 transition-opacity group-hover:opacity-100">
                {signingOut ? "Signing out..." : "Sign out"}
              </span>
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile backdrop */}
      {mobileMenuOpen && (
        <button
          type="button"
          aria-label="Close navigation"
          onClick={() => setMobileMenuOpen(false)}
          className="fixed inset-0 z-40 bg-black/70 lg:hidden"
        />
      )}

      {/* Mobile sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-[280px] border-r border-white/10 bg-[#0B0F18] transition-transform duration-300 lg:hidden ${
          mobileMenuOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex h-[76px] items-center justify-between border-b border-white/[0.07] px-5">
          <Link
            href="/customer/dashboard"
            onClick={() => setMobileMenuOpen(false)}
            className="flex items-center gap-3"
          >
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#D4AF37] font-black text-[#080B12]">
              V
            </span>

            <span className="font-semibold">
              Verivo<span className="text-[#E5C76B]">.</span>
            </span>
          </Link>

          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            aria-label="Close menu"
            className="flex h-10 w-10 items-center justify-center rounded-xl text-gray-400 hover:bg-white/5 hover:text-white"
          >
            <X size={20} />
          </button>
        </div>

        <nav className="space-y-2 overflow-y-auto px-4 py-6 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {navigation.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.href);

            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileMenuOpen(false)}
                className={`flex items-center gap-3 rounded-xl px-3 py-3 text-sm transition ${
                  active
                    ? "bg-[#D4AF37]/10 text-[#E5C76B]"
                    : "text-gray-400 hover:bg-white/5 hover:text-white"
                }`}
              >
                <span className="flex h-9 w-9 shrink-0 items-center justify-center">
                  <Icon size={19} />
                </span>
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="absolute inset-x-4 bottom-5">
          <button
            type="button"
            onClick={handleSignOut}
            disabled={signingOut}
            className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-sm text-gray-400 hover:bg-red-500/10 hover:text-red-400 disabled:opacity-50"
          >
            <LogOut size={19} />
            {signingOut ? "Signing out..." : "Sign out"}
          </button>
        </div>
      </aside>

      {/* Main application area */}
      <div className="min-h-screen lg:pl-[76px]">
        {/* Topbar */}
        <header className="sticky top-0 z-30 border-b border-white/[0.07] bg-[#080B12]/95 backdrop-blur-xl">
          <div className="flex h-[76px] items-center justify-between gap-3 px-4 sm:gap-5 sm:px-6 xl:px-10">
            <div className="flex min-w-0 items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                aria-label="Open navigation"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/10 text-gray-300 hover:bg-white/5 lg:hidden"
              >
                <Menu size={20} />
              </button>

              <div className="hidden min-w-0 sm:block">
                <p className="text-xs text-gray-500">Customer space</p>
                <p className="mt-1 text-sm font-medium text-gray-200">
                  Shop with confidence.
                </p>
              </div>
            </div>

            {/* Search */}
            <form
              onSubmit={handleSearch}
              className="flex min-w-0 max-w-[480px] flex-1 items-center gap-3 rounded-xl border border-white/[0.08] bg-[#101520] px-3.5 py-2.5 transition focus-within:border-[#D4AF37]/50 sm:mx-5 sm:px-4"
            >
              <Search size={18} className="shrink-0 text-gray-500" />

              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search products..."
                aria-label="Search products"
                className="w-full min-w-0 bg-transparent text-sm text-white outline-none placeholder:text-gray-600"
              />

              <kbd className="hidden rounded-md border border-white/10 px-1.5 py-0.5 text-[10px] text-gray-500 md:inline">
                ENTER
              </kbd>
            </form>

            {/* Topbar actions */}
            <div className="flex shrink-0 items-center gap-1 sm:gap-2">
              <Link
                href="/cart"
                aria-label="Shopping cart"
                className="flex h-10 w-10 items-center justify-center rounded-xl text-gray-400 transition hover:bg-white/5 hover:text-[#E5C76B]"
              >
                <ShoppingCart size={19} />
              </Link>

              <Link
                href="/customer/notifications"
                aria-label="Notifications"
                className="hidden h-10 w-10 items-center justify-center rounded-xl text-gray-400 transition hover:bg-white/5 hover:text-[#E5C76B] sm:flex"
              >
                <Bell size={19} />
              </Link>

              {/* Profile menu */}
              <div className="relative ml-1">
                <button
                  type="button"
                  onClick={() => setProfileOpen((open) => !open)}
                  aria-expanded={profileOpen}
                  aria-label="Open account menu"
                  className="flex h-11 items-center gap-2 rounded-xl border border-white/[0.08] bg-[#101520] px-2 transition hover:border-white/20"
                >
                  <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#D4AF37]/10 text-[#E5C76B]">
                    <UserRound size={17} />
                  </span>

                  <ChevronDown
                    size={15}
                    className="hidden text-gray-500 sm:block"
                  />
                </button>

                {profileOpen && (
                  <>
                    <button
                      type="button"
                      aria-label="Close account menu"
                      onClick={() => setProfileOpen(false)}
                      className="fixed inset-0 z-40 cursor-default"
                    />

                    <div className="absolute right-0 top-full z-50 mt-3 w-52 rounded-2xl border border-white/10 bg-[#111722] p-2 shadow-2xl shadow-black/30">
                      <p className="px-3 py-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-gray-500">
                        Account
                      </p>

                      <Link
                        href="/customer/profile"
                        onClick={() => setProfileOpen(false)}
                        className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-gray-300 hover:bg-white/5 hover:text-white"
                      >
                        <UserRound size={17} />
                        My profile
                      </Link>

                      <Link
                        href="/customer/settings"
                        onClick={() => setProfileOpen(false)}
                        className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-gray-300 hover:bg-white/5 hover:text-white"
                      >
                        <Settings size={17} />
                        Settings
                      </Link>

                      <div className="my-2 border-t border-white/[0.07]" />

                      <button
                        type="button"
                        onClick={handleSignOut}
                        disabled={signingOut}
                        className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-red-400 hover:bg-red-500/10 disabled:opacity-50"
                      >
                        <LogOut size={17} />
                        {signingOut ? "Signing out..." : "Sign out"}
                      </button>
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>
        </header>

        {/* Dashboard page renders here */}
        <main className="mx-auto min-h-[calc(100vh-76px)] w-full max-w-[1600px] bg-[#080B12] px-4 py-6 sm:px-6 sm:py-8 xl:px-10">
          {children}
        </main>

        <footer className="border-t border-white/[0.06] bg-[#080B12] px-4 py-5 text-center text-xs text-gray-600 sm:px-6">
          Verivo · Shop smarter. Shop with confidence.
        </footer>
      </div>
    </div>
  );
}