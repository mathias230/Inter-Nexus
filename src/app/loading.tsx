export default function Loading() {
  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-10 sm:px-6 lg:px-8">
      <div className="h-8 w-48 animate-pulse rounded-lg bg-white/[0.06]" />
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="h-64 animate-pulse rounded-2xl border border-white/[0.06] bg-[#0d1016] lg:col-span-7" />
        <div className="h-64 animate-pulse rounded-2xl border border-white/[0.06] bg-[#0d1016] lg:col-span-5" />
      </div>
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {[1, 2, 3].map((i) => (
          <div
            key={i}
            className="h-44 animate-pulse rounded-2xl border border-white/[0.06] bg-[#0d1016]"
          />
        ))}
      </div>
    </div>
  );
}
