export default function ProductsLoading() {
  return (
    <main className="min-h-screen bg-[#0b1120] px-4 py-12 text-[#F5F1E8] sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl animate-pulse">
        <div className="h-9 w-56 rounded-xl bg-white/10" />
        <div className="mt-8 grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }).map((_, index) => (
            <div key={index} className="h-80 rounded-3xl bg-white/[0.06]" />
          ))}
        </div>
      </div>
    </main>
  );
}
