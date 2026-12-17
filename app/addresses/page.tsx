import { requireRole } from "@/libs/supabase/role-guard";
import CustomerShell from "@/components/customer/customer-shell";
import AddressManager from "@/components/addresses/address-manager";

export const dynamic = "force-dynamic";

export default async function AddressesPage() {
  await requireRole("customer");

  return (
    <CustomerShell>
      <main className="min-h-screen bg-[#080B12] px-4 py-8 text-[#F5F1E8] sm:px-6 lg:px-10">
        <div className="mx-auto max-w-6xl">
          <div className="mb-7">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#E5C76B]">Delivery preferences</p>
            <h1 className="mt-2 text-3xl font-bold tracking-tight">My addresses</h1>
            <p className="mt-2 text-sm text-gray-400">Manage private delivery addresses saved to your customer account.</p>
          </div>
          <AddressManager />
        </div>
      </main>
    </CustomerShell>
  );
}
