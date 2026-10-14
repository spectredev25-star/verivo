import Link from "next/link";

const items = [
  { name: "Heritage Rice Pack", quantity: 1, price: "₦ 8,400" },
  { name: "Portable Blender", quantity: 1, price: "₦ 14,700" },
  { name: "Citrus Glow Serum", quantity: 2, price: "₦ 22,600" },
];

const subtotal = "₦ 45,700";
const shipping = "₦ 1,500";
const total = "₦ 47,200";

export default function CustomerCartPage() {
  return (
    <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="flex items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#E5C76B]">Cart</p>
          <h1 className="mt-2 text-3xl font-bold text-[#F5F1E8]">Your basket</h1>
        </div>

        <Link href="/products" className="text-sm font-semibold text-[#E5C76B] hover:text-[#D4AF37]">
          Continue shopping →
        </Link>
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-[1.2fr_0.8fr]">
        <div className="space-y-4">
          {items.map((item) => (
            <div key={item.name} className="flex flex-col gap-4 rounded-2xl border border-[#292621] bg-[#111827] p-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-lg font-semibold text-[#F5F1E8]">{item.name}</p>
                <p className="text-sm text-[#A8A29A]">Qty: {item.quantity}</p>
              </div>

              <div className="flex items-center gap-4">
                <span className="text-lg font-bold text-[#E5C76B]">{item.price}</span>
                <button className="rounded-full border border-[#E2E8F0] px-3 py-2 text-xs font-semibold text-[#F5F1E8] hover:border-[#E5C76B]">
                  Remove
                </button>
              </div>
            </div>
          ))}
        </div>

        <aside className="rounded-[28px] border border-[#292621] bg-[#111827] p-6">
          <h2 className="text-xl font-bold text-[#F5F1E8]">Order summary</h2>

          <div className="mt-5 space-y-3 text-sm text-[#A8A29A]">
            <div className="flex items-center justify-between">
              <span>Subtotal</span>
              <span>{subtotal}</span>
            </div>
            <div className="flex items-center justify-between">
              <span>Shipping</span>
              <span>{shipping}</span>
            </div>
            <div className="flex items-center justify-between border-t border-[#292621] pt-3 text-[#F5F1E8]">
              <span>Total</span>
              <span className="text-lg font-bold text-[#E5C76B]">{total}</span>
            </div>
          </div>

          <button className="mt-6 w-full rounded-full bg-[#D4AF37] px-4 py-3 text-sm font-semibold text-[#0b1120] hover:bg-[#B8962E]">
            Proceed to checkout
          </button>
        </aside>
      </div>
    </section>
  );
}
