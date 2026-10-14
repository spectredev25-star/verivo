import Link from "next/link";

const stats = [
  { label: "Orders", value: "12" },
  { label: "Saved items", value: "7" },
  { label: "Rewards", value: "₦ 4,600" },
];

export default function CustomerDashboardPage() {
  return (
    <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#E5C76B]">Customer dashboard</p>
          <h1 className="mt-2 text-3xl font-bold text-[#F5F1E8]">Welcome back</h1>
        </div>

        <Link href="/products" className="rounded-full bg-[#D4AF37] px-4 py-2 text-sm font-semibold text-[#0b1120] hover:bg-[#B8962E]">
          Keep shopping
        </Link>
      </div>

      <div className="mt-8 grid gap-4 md:grid-cols-3">
        {stats.map((stat) => (
          <div key={stat.label} className="rounded-2xl border border-[#292621] bg-[#111827] p-5">
            <p className="text-xs uppercase tracking-[0.18em] text-[#A8A29A]">{stat.label}</p>
            <p className="mt-3 text-3xl font-bold text-[#E5C76B]">{stat.value}</p>
          </div>
        ))}
      </div>

      <div className="mt-8 rounded-[28px] border border-[#292621] bg-[#111827] p-6">
        <h2 className="text-xl font-bold text-[#F5F1E8]">Recent orders</h2>

        <div className="mt-5 space-y-4">
          {[
            { id: "#V-24018", item: "Heritage Rice Pack", status: "Out for delivery" },
            { id: "#V-23987", item: "Portable Blender", status: "Delivered" },
            { id: "#V-23940", item: "Citrus Glow Serum", status: "Processing" },
          ].map((order) => (
            <div key={order.id} className="flex flex-col gap-2 rounded-2xl border border-[#292621] bg-[#0b1120] p-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="font-semibold text-[#F5F1E8]">{order.item}</p>
                <p className="text-sm text-[#A8A29A]">{order.id}</p>
              </div>
              <span className="rounded-full bg-[#D4AF37]/15 px-2.5 py-1 text-xs font-semibold uppercase tracking-[0.12em] text-[#E5C76B]">
                {order.status}
              </span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
