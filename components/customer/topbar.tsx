
"use client";

import Link from "next/link";
import { useState } from "react";
import { usePathname } from "next/navigation";
import {
  Menu,
  Search,
  ShoppingBag,
  ShoppingCart,
  Bell,
  UserRound,
  MapPin,
  Settings,
  LogOut,
} from "lucide-react";

import { createClient } from "@/libs/supabase/client";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { Separator } from "@/components/ui/separator";
import { toast } from "sonner";

const navigation = [
  { label: "Dashboard", href: "/dashboard", icon: ShoppingBag },
  { label: "Shop", href: "/shop", icon: Search },
  { label: "Orders", href: "/orders", icon: ShoppingBag },
  { label: "Wishlist", href: "/wishlist", icon: Bell },
  { label: "Addresses", href: "/addresses", icon: MapPin },
  { label: "Settings", href: "/settings", icon: Settings },
];

export default function CustomerTopbar() {
  const pathname = usePathname();

  const [search, setSearch] = useState("");
  const [loggingOut, setLoggingOut] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  async function handleLogout() {
    if (loggingOut) return;

    setLoggingOut(true);

    try {
      const supabase = createClient();
      const { error } = await supabase.auth.signOut();

      if (error) {
        toast.error("Unable to sign out. Please try again.");
        return;
      }

      window.location.assign("/login");
    } catch {
      toast.error("Something went wrong while signing out.");
    } finally {
      setLoggingOut(false);
    }
  }

  function handleSearch(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const query = search.trim();

    if (!query) return;

    window.location.assign(`/shop?q=${encodeURIComponent(query)}`);
  }

  function isActive(href: string) {
    if (href === "/dashboard") {
      return pathname === "/dashboard";
    }

    return pathname === href || pathname.startsWith(`${href}/`);
  }

  return (
    <header className="sticky top-0 z-30 border-b border-white/8 bg-[#0B1120]/95 backdrop-blur-xl">
      <div className="flex h-[76px] items-center gap-3 px-4 sm:px-6 lg:px-8">
        {/* Mobile navigation */}
        <Sheet
          open={mobileMenuOpen}
          onOpenChange={setMobileMenuOpen}
        >
          <SheetTrigger
            aria-label="Open navigation"
            className="inline-flex size-9 shrink-0 items-center justify-center rounded-lg text-[#F5F1E8] transition hover:bg-white/10 hover:text-[#E5C76B] lg:hidden"
          >
            <Menu size={21} />
          </SheetTrigger>

          <SheetContent
            side="left"
            className="w-[280px] border-[#292D38] bg-[#0B1120] text-[#F5F1E8]"
          >
            <SheetHeader>
              <SheetTitle className="text-left text-2xl font-bold text-[#E5C76B]">
                Verivo
              </SheetTitle>
            </SheetHeader>

            <Separator className="my-5 bg-white/10" />

            <nav
              aria-label="Mobile navigation"
              className="flex flex-col gap-2"
            >
              {navigation.map((item) => {
                const Icon = item.icon;
                const active = isActive(item.href);

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileMenuOpen(false)}
                    aria-current={active ? "page" : undefined}
                    className={`flex items-center gap-3 rounded-xl px-4 py-3 text-sm transition-colors ${
                      active
                        ? "bg-[#D4AF37] font-semibold text-[#0B1120]"
                        : "text-[#A8A29A] hover:bg-white/5 hover:text-[#E5C76B]"
                    }`}
                  >
                    <Icon size={19} />
                    {item.label}
                  </Link>
                );
              })}
            </nav>
          </SheetContent>
        </Sheet>

        {/* Mobile brand */}
        <Link
          href="/dashboard"
          className="shrink-0 text-xl font-extrabold tracking-tight text-[#E5C76B] sm:text-2xl lg:hidden"
        >
          Verivo
        </Link>

        {/* Product search */}
        <form
          onSubmit={handleSearch}
          role="search"
          className="ml-auto flex w-full max-w-xl items-center"
        >
          <div className="relative w-full">
            <Search
              size={18}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#A8A29A]"
            />

            <Input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search products, brands and stores..."
              aria-label="Search products, brands and stores"
              className="h-11 border-white/10 bg-[#111827] pl-10 text-[#F5F1E8] placeholder:text-[#777F8D] focus-visible:ring-[#D4AF37]"
            />
          </div>
        </form>

        {/* Quick actions */}
        <nav
          aria-label="Account actions"
          className="flex shrink-0 items-center gap-1 sm:gap-2"
        >
          <Link
            href="/orders"
            aria-label="Order history"
            title="Order history"
            className="hidden size-9 items-center justify-center rounded-lg text-[#A8A29A] transition hover:bg-white/10 hover:text-[#E5C76B] sm:inline-flex"
          >
            <ShoppingBag size={20} />
          </Link>

          <Link
            href="/cart"
            aria-label="Shopping cart"
            title="Shopping cart"
            className="inline-flex size-9 items-center justify-center rounded-lg text-[#A8A29A] transition hover:bg-white/10 hover:text-[#E5C76B]"
          >
            <ShoppingCart size={20} />
          </Link>

          <Link
            href="/notifications"
            aria-label="Notifications"
            title="Notifications"
            className="hidden size-9 items-center justify-center rounded-lg text-[#A8A29A] transition hover:bg-white/10 hover:text-[#E5C76B] sm:inline-flex"
          >
            <Bell size={19} />
          </Link>

          {/* Profile menu */}
          <DropdownMenu>
            <DropdownMenuTrigger
              aria-label="Open account menu"
              className="inline-flex size-10 items-center justify-center rounded-full outline-none transition hover:bg-white/10 focus-visible:ring-2 focus-visible:ring-[#D4AF37]"
            >
              <Avatar className="size-9 border border-[#D4AF37]/40">
                <AvatarFallback className="bg-[#D4AF37]/15 text-sm font-semibold text-[#E5C76B]">
                  <UserRound size={18} />
                </AvatarFallback>
              </Avatar>
            </DropdownMenuTrigger>

            <DropdownMenuContent
              align="end"
              className="w-52 border-[#303747] bg-[#111827] text-[#F5F1E8]"
            >
              <DropdownMenuItem
                onClick={() => window.location.assign("/profile")}
                className="cursor-pointer"
              >
                <UserRound className="mr-2 size-4" />
                My profile
              </DropdownMenuItem>

              <DropdownMenuItem
                onClick={() => window.location.assign("/addresses")}
                className="cursor-pointer"
              >
                <MapPin className="mr-2 size-4" />
                My addresses
              </DropdownMenuItem>

              <DropdownMenuItem
                onClick={() => window.location.assign("/orders")}
                className="cursor-pointer"
              >
                <ShoppingBag className="mr-2 size-4" />
                Order history
              </DropdownMenuItem>

              <DropdownMenuItem
                onClick={() => window.location.assign("/settings")}
                className="cursor-pointer"
              >
                <Settings className="mr-2 size-4" />
                Settings
              </DropdownMenuItem>

              <DropdownMenuSeparator className="bg-white/10" />

              <DropdownMenuItem
                disabled={loggingOut}
                onClick={() => void handleLogout()}
                className="cursor-pointer text-red-400 focus:text-red-400"
              >
                <LogOut className="mr-2 size-4" />
                {loggingOut ? "Signing out..." : "Sign out"}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </nav>
      </div>
    </header>
  );
}
