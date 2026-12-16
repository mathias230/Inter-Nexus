import Link from 'next/link';

export function Footer() {
  return (
    <footer className="relative z-10 mt-28 border-t border-white/[0.07] bg-[#07080b]">
      <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-6 px-4 py-12 sm:flex-row sm:px-6 lg:px-8">
        <div className="flex items-center gap-3">
          <span className="h-1.5 w-1.5 rounded-full bg-[#4f8bff]" />
          <span className="text-xs font-semibold uppercase tracking-[0.16em] text-white">
            InterXI <span className="font-light text-zinc-400">FC</span>
          </span>
          <span className="text-xs text-zinc-500">· Milano Eternal</span>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-6 text-xs text-zinc-400">
          <Link href="/matches" className="transition hover:text-white">
            Partidos
          </Link>
          <Link href="/squad" className="transition hover:text-white">
            Plantilla
          </Link>
          <Link href="/club" className="transition hover:text-white">
            Club &amp; Trofeos
          </Link>
          <Link href="/gallery" className="transition hover:text-white">
            Galería
          </Link>
        </div>

        <p className="font-tabular text-[11px] uppercase tracking-[0.2em] text-zinc-600">
          45.4642° N · 9.1900° E
        </p>
      </div>
    </footer>
  );
}
