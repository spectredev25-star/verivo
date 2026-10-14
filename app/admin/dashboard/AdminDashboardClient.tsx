
"use client";

import { useState } from "react";
import Link from "next/link";
import {
  LayoutDashboard,
  Users,
  Store,
  Package,
  ShoppingCart,
  ShieldCheck,
  Settings,
  Menu,
  X,
  Search,
  Bell,
  ArrowUpRight,
  ArrowRight,
  Clock3,
  CircleCheck,
  CircleAlert,
  TrendingUp,
  Activity,
  LogOut,
  UserRound,
} from "lucide-react";
import { createClient } from "@/libs/supabase/client";

const navigation = [
  { label: "Overview", href: "/admin/dashboard", icon: LayoutDashboard },
  { label: "Vendors", href: "/admin/vendors", icon: Store },
  { label: "Verifications", href: "/admin/verifications", icon: ShieldCheck },
  { label: "Products", href: "/admin/products", icon: Package },
  { label: "Orders", href: "/admin/orders", icon: ShoppingCart },
  { label: "Customers", href: "/admin/customers", icon: Users },
  { label: "Settings", href: "/admin/settings", icon: Settings },
];

const stats = [
  {
    label: "Total customers",
    value: "—",
    note: "Connect customer data",
    icon: Users,
  },
  {
    label: "Registered vendors",
    value: "—",
    note: "Connect vendor data",
    icon: Store,
  },
  {
    label: "Pending verification",
    value: "—",
    note: "Applications awaiting review",
    icon: ShieldCheck,
  },
  {
    label: "Total orders",
    value: "—",
    note: "Connect order data",
    icon: ShoppingCart,
  },
];

function SidebarLink({
  item,
  onNavigate,
}: {
  item: (typeof navigation)[number];
  onNavigate?: () => void;
}) {
  const Icon = item.icon;

  return (
    <Link
      href={item.href}
      onClick={onNavigate}
      aria-current={item.href === "/admin/dashboard" ? "page" : undefined}
      className={`group flex items-center gap-3 rounded-xl px-3 py-3 text-sm transition ${
        item.href === "/admin/dashboard"
          ? "bg-[#D4AF37] font-semibold text-[#0B1120]"
          : "text-[#A8A29A] hover:bg-white/[0.06] hover:text-[#E5C76B]"
      }`}
    >
      <Icon size={19} />
      <span>{item.label}</span>
      <ArrowUpRight
        size={14}
        className="ml-auto opacity-0 transition group-hover:opacity-70"
      />
    </Link>
  );
}

export default function AdminDashboardPage() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  async function handleLogout() {
    if (loggingOut) return;
    setLoggingOut(true);

    try {
      const supabase = createClient();
      const { error } = await supabase.auth.signOut();

      if (error) {
        window.alert("Unable to sign out. Please try again.");
        return;
      }

      window.location.assign("/login");
    } catch {
      window.alert("Something went wrong while signing out.");
    } finally {
      setLoggingOut(false);
    }
  }

  return (
    <main className="min-h-screen bg-[#0B1120] text-[#F5F1E8]">
      {/* Mobile sidebar overlay */}
      {mobileOpen && (
        <button
          aria-label="Close navigation overlay"
          onClick={() => setMobileOpen(false)}
          className="fixed inset-0 z-40 bg-black/60 lg:hidden"
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-[260px] flex-col border-r border-white/[0.08] bg-[#0B1120] transition-transform duration-200 lg:translate-x-0 ${
          mobileOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex h-[76px] items-center justify-between border-b border-white/[0.08] px-6">
          <Link
            href="/admin/dashboard"
            className="text-2xl font-extrabold tracking-tight text-[#E5C76B]"
          >
            Verivo<span className="text-[#F5F1E8]">.</span>
          </Link>

          <button
            onClick={() => setMobileOpen(false)}
            aria-label="Close navigation"
            className="rounded-lg p-2 text-[#A8A29A] hover:bg-white/10 lg:hidden"
          >
            <X size={20} />
          </button>
        </div>

        <div className="border-b border-white/[0.08] px-5 py-5">
          <div className="flex items-center gap-3 rounded-xl bg-white/[0.04] p-3">
            <div className="flex size-10 items-center justify-center rounded-xl border border-[#D4AF37]/30 bg-[#D4AF37]/10 text-[#E5C76B]">
              <ShieldCheck size={21} />
            </div>
            <div>
              <p className="text-sm font-semibold">Admin workspace</p>
              <p className="mt-1 text-xs text-[#A8A29A]">
                Marketplace control
              </p>
            </div>
          </div>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto px-4 py-5">
          <p className="mb-3 px-3 text-[10px] font-semibold uppercase tracking-[0.2em] text-[#777F8D]">
            Workspace
          </p>

          {navigation.map((item) => (
            <SidebarLink
              key={item.href}
              item={item}
              onNavigate={() => setMobileOpen(false)}
            />
          ))}
        </nav>

        <div className="border-t border-white/[0.08] p-4">
          <div className="mb-3 flex items-center gap-3 rounded-xl px-2 py-2">
            <div className="flex size-9 items-center justify-center rounded-full bg-[#D4AF37]/15 text-[#E5C76B]">
              <UserRound size={18} />
            </div>
            <div>
              <p className="text-sm font-medium">Administrator</p>
              <p className="text-xs text-[#A8A29A]">Verivo admin</p>
            </div>
          </div>

          <button
            onClick={() => void handleLogout()}
            disabled={loggingOut}
            className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-sm text-[#A8A29A] transition hover:bg-red-400/10 hover:text-red-300 disabled:opacity-50"
          >
            <LogOut size={18} />
            {loggingOut ? "Signing out..." : "Sign out"}
          </button>
        </div>
      </aside>

      {/* Main content */}
      <div className="min-h-screen lg:pl-[260px]">
        {/* Topbar */}
        <header className="sticky top-0 z-30 flex h-[76px] items-center gap-4 border-b border-white/[0.08] bg-[#0B1120]/90 px-4 backdrop-blur-xl sm:px-6 lg:px-8">
          <button
            onClick={() => setMobileOpen(true)}
            aria-label="Open navigation"
            className="rounded-lg p-2 text-[#A8A29A] hover:bg-white/10 lg:hidden"
          >
            <Menu size={21} />
          </button>

          <div className="min-w-0">
            <p className="text-xs text-[#A8A29A]">Verivo / Admin</p>
            <h1 className="mt-1 truncate text-sm font-semibold sm:text-base">
              Overview
            </h1>
          </div>

          <div className="ml-auto flex items-center gap-2 sm:gap-3">
            <div className="hidden items-center gap-2 rounded-xl border border-white/10 bg-[#111827] px-3 sm:flex">
              <Search size={16} className="text-[#777F8D]" />
              <input
                aria-label="Search admin workspace"
                placeholder="Search workspace..."
                className="h-10 w-36 bg-transparent text-sm outline-none placeholder:text-[#777F8D] xl:w-52"
              />
            </div>

            <button
              aria-label="Notifications"
              title="Notifications"
              className="relative flex size-10 items-center justify-center rounded-xl border border-white/10 text-[#A8A29A] transition hover:bg-white/[0.06] hover:text-[#E5C76B]"
            >
              <Bell size={18} />
              <span className="absolute right-2 top-2 size-1.5 rounded-full bg-[#D4AF37]" />
            </button>

            <div className="flex size-10 items-center justify-center rounded-xl border border-[#D4AF37]/30 bg-[#D4AF37]/10 text-[#E5C76B]">
              <ShieldCheck size={19} />
            </div>
          </div>
        </header>

        <div className="mx-auto max-w-[1600px] space-y-8 p-4 sm:p-6 lg:p-8">
          {/* Welcome */}
          <section className="relative overflow-hidden rounded-3xl border border-[#D4AF37]/20 bg-gradient-to-br from-[#182131] via-[#101827] to-[#0B1120] p-6 sm:p-8">
            <div className="pointer-events-none absolute -right-10 -top-24 size-64 rounded-full bg-[#D4AF37]/10 blur-3xl" />

            <div className="relative flex flex-col justify-between gap-6 md:flex-row md:items-end">
              <div>
                <span className="inline-flex items-center gap-2 rounded-full border border-[#D4AF37]/25 bg-[#D4AF37]/10 px-3 py-1.5 text-xs font-medium text-[#E5C76B]">
                  <Activity size={14} />
                  Administration
                </span>

                <h2 className="mt-5 text-2xl font-bold tracking-tight sm:text-4xl">
                  Marketplace overview
                </h2>

                <p className="mt-3 max-w-xl text-sm leading-6 text-[#A8A29A] sm:text-base">
                  Monitor marketplace activity, verify vendors, and keep
                  customer transactions running smoothly.
                </p>
              </div>

              <Link
                href="/admin/verifications"
                className="inline-flex h-11 items-center justify-center gap-2 self-start rounded-xl bg-[#D4AF37] px-5 text-sm font-semibold text-[#0B1120] transition hover:bg-[#E5C76B] md:self-auto"
              >
                Review vendors
                <ArrowRight size={17} />
              </Link>
            </div>
          </section>

          {/* Data status */}
          <div className="flex items-start gap-3 rounded-xl border border-blue-400/20 bg-blue-400/[0.05] p-4">
            <CircleAlert
              size={19}
              className="mt-0.5 shrink-0 text-blue-300"
            />
            <div>
              <p className="text-sm font-medium text-blue-200">
                Dashboard data is not connected yet
              </p>
              <p className="mt-1 text-sm leading-6 text-[#A8A29A]">
                Statistics below will remain blank until connected to your
                Supabase tables. No sample figures are presented as live data.
              </p>
            </div>
          </div>

          {/* Statistics */}
          <section>
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-base font-semibold">Marketplace metrics</h2>
              <span className="text-xs text-[#777F8D]">Awaiting data</span>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {stats.map((stat) => {
                const Icon = stat.icon;

                return (
                  <article
                    key={stat.label}
                    className="rounded-2xl border border-white/[0.08] bg-[#111827] p-5"
                  >
                    <div className="flex items-start justify-between">
                      <p className="text-sm text-[#A8A29A]">{stat.label}</p>
                      <div className="rounded-xl bg-[#D4AF37]/10 p-2.5 text-[#E5C76B]">
                        <Icon size={19} />
                      </div>
                    </div>

                    <p className="mt-5 text-3xl font-bold tracking-tight">
                      {stat.value}
                    </p>
                    <p className="mt-2 text-xs text-[#777F8D]">{stat.note}</p>
                  </article>
                );
              })}
            </div>
          </section>

          {/* Management panels */}
          <section className="grid grid-cols-1 gap-6 xl:grid-cols-3">
            <article className="rounded-2xl border border-white/[0.08] bg-[#111827] xl:col-span-2">
              <div className="flex items-center justify-between border-b border-white/[0.08] p-5">
                <div>
                  <h2 className="font-semibold">Vendor verification queue</h2>
                  <p className="mt-1 text-xs text-[#A8A29A]">
                    Review vendor applications before granting marketplace
                    selling access.
                  </p>
                </div>
                <ShieldCheck size={20} className="text-[#E5C76B]" />
              </div>

              <div className="flex flex-col items-center px-6 py-12 text-center">
                <div className="flex size-12 items-center justify-center rounded-2xl bg-[#D4AF37]/10 text-[#E5C76B]">
                  <Clock3 size={23} />
                </div>
                <h3 className="mt-4 font-medium">Verification data pending</h3>
                <p className="mt-2 max-w-sm text-sm leading-6 text-[#A8A29A]">
                  Connect your vendor application table to review submitted
                  businesses here.
                </p>
                <Link
                  href="/admin/verifications"
                  className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-[#E5C76B] hover:text-[#F5F1E8]"
                >
                  Open verifications <ArrowRight size={16} />
                </Link>
              </div>
            </article>

            <article className="rounded-2xl border border-white/[0.08] bg-[#111827]">
              <div className="border-b border-white/[0.08] p-5">
                <h2 className="font-semibold">Admin shortcuts</h2>
                <p className="mt-1 text-xs text-[#A8A29A]">
                  Common management tasks
                </p>
              </div>

              <div className="space-y-2 p-4">
                {[
                  {
                    label: "Manage vendors",
                    description: "Vendor accounts and status",
                    href: "/admin/vendors",
                    icon: Store,
                  },
                  {
                    label: "Review products",
                    description: "Marketplace listings",
                    href: "/admin/products",
                    icon: Package,
                  },
                  {
                    label: "Manage orders",
                    description: "Customer purchases",
                    href: "/admin/orders",
                    icon: ShoppingCart,
                  },
                  {
                    label: "View customers",
                    description: "Registered customer accounts",
                    href: "/admin/customers",
                    icon: Users,
                  },
                ].map((item) => {
                  const Icon = item.icon;

                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      className="flex items-center gap-3 rounded-xl p-3 transition hover:bg-white/[0.04]"
                    >
                      <div className="rounded-lg bg-white/[0.05] p-2 text-[#E5C76B]">
                        <Icon size={18} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium">{item.label}</p>
                        <p className="mt-1 text-xs text-[#A8A29A]">
                          {item.description}
                        </p>
                      </div>
                      <ArrowUpRight
                        size={15}
                        className="text-[#777F8D]"
                      />
                    </Link>
                  );
                })}
              </div>
            </article>
          </section>

          {/* Activity */}
          <section className="rounded-2xl border border-white/[0.08] bg-[#111827]">
            <div className="flex items-center justify-between border-b border-white/[0.08] p-5">
              <div>
                <h2 className="font-semibold">Recent activity</h2>
                <p className="mt-1 text-xs text-[#A8A29A]">
                  Important marketplace events
                </p>
              </div>
              <TrendingUp size={19} className="text-[#E5C76B]" />
            </div>

            <div className="flex flex-col items-center px-6 py-10 text-center">
              <CircleCheck size={28} className="text-[#777F8D]" />
              <p className="mt-3 text-sm font-medium">
                Activity feed not connected
              </p>
              <p className="mt-2 max-w-md text-sm leading-6 text-[#A8A29A]">
                Once order, vendor verification, and moderation events are
                available, this section can show a chronological audit feed.
              </p>
            </div>
          </section>

          <footer className="flex flex-col gap-2 border-t border-white/[0.08] py-5 text-xs text-[#777F8D] sm:flex-row sm:items-center sm:justify-between">
            <p>Verivo Administration</p>
            <p>Protect customer data. Verify vendors. Maintain trust.</p>
          </footer>
        </div>
      </div>
    </main>
  );
}
