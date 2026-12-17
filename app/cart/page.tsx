import { requireRole } from "@/libs/supabase/role-guard";
import CartClient from "@/components/cart/cart-client";
import CustomerShell from "@/components/customer/customer-shell";

export const dynamic = "force-dynamic";

export default async function CartPage() {
  await requireRole("customer");

  return (
    <CustomerShell>
      <main className="min-h-screen bg-[#080B12] px-4 py-8 text-[#F5F1E8] sm:px-6 lg:px-10">
        <div className="mx-auto max-w-7xl">
        <div className="mb-7">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#E5C76B]">Your shopping bag</p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight">My cart</h1>
          <p className="mt-2 text-sm text-gray-400">Review your items and the latest catalogue prices.</p>
        </div>
          <CartClient />
        </div>
      </main>
    </CustomerShell>
  );
}
