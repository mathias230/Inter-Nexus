'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ArrowRight, Menu, X, LogOut, ShieldCheck } from 'lucide-react';
import { useAuth } from './AuthProvider';

const NAV_LINKS = [
  { href: '/', label: 'Inicio' },
  { href: '/matches', label: 'Partidos' },
  { href: '/squad', label: 'Plantilla' },
  { href: '/club', label: 'Club & Trofeos' },
  { href: '/gallery', label: 'Galería' },
];

export function Navbar() {
  const pathname = usePathname();
  const { user, profile, signOut } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);

  const isActive = (href: string) =>
    href === '/' ? pathname === '/' : pathname.startsWith(href);

  return (
    <header className="fixed top-0 left-0 right-0 z-50 border-b border-white/[0.07] bg-[#07080b]/90 backdrop-blur-md">
      <div className="mx-auto flex h-[4.25rem] max-w-7xl items-center justify-between gap-3 px-4 sm:h-20 sm:px-6 lg:px-8">
        {/* Minimalist Geometric Emblem + Brand */}
        <Link
          href="/"
          className="group flex shrink-0 items-center gap-3 focus:outline-none"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-[#0d1016] transition group-hover:border-[#4f8bff]/50">
            <svg
              viewBox="0 0 24 24"
              className="h-4.5 w-4.5"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
            >
              <path
                d="M12 2.5L19.5 6.5V12.5C19.5 17.2 16.2 20.5 12 22C7.8 20.5 4.5 17.2 4.5 12.5V6.5L12 2.5Z"
                className="text-zinc-200"
              />
              <path
                d="M9 9.5L15 14.5M15 9.5L9 14.5"
                className="text-[#4f8bff]"
              />
            </svg>
          </span>
          <span className="text-base font-semibold uppercase tracking-[0.14em] text-white sm:tracking-[0.16em]">
            InterXI <span className="font-light text-zinc-400">FC</span>
          </span>
        </Link>

        {/* Clean Spaced Navigation (adapts cleanly to windowed & full desktop) */}
        <nav className="hidden items-center gap-4 md:flex lg:gap-7">
          {NAV_LINKS.map((link) => {
            const active = isActive(link.href);
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`relative whitespace-nowrap py-1.5 text-xs font-medium tracking-wide transition-colors ${
                  active ? 'text-white' : 'text-zinc-400 hover:text-white'
                }`}
              >
                {link.label}
                {active && (
                  <span className="absolute inset-x-0 -bottom-0.5 h-px bg-white" />
                )}
              </Link>
            );
          })}
        </nav>

        {/* Right Session Controls */}
        <div className="hidden shrink-0 items-center gap-2 md:flex">
          {user && profile ? (
            <>
              {profile.role === 'admin' && profile.status === 'approved' && (
                <Link
                  href="/admin"
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#d4bf92]/40 bg-[#d4bf92]/10 px-3 py-1.5 text-xs font-medium text-[#d4bf92] transition hover:bg-[#d4bf92]/20"
                >
                  <ShieldCheck className="h-3.5 w-3.5" />
                  Admin
                </Link>
              )}

              {profile.status === 'pending' ? (
                <span className="rounded-full border border-white/15 px-3 py-1.5 font-mono text-[11px] text-zinc-400">
                  Pendiente
                </span>
              ) : (
                <Link
                  href={`/players/${profile.id}`}
                  className="pill-outline max-w-[140px] truncate px-3.5 py-1.5 text-xs"
                >
                  {profile.gamertag}
                </Link>
              )}

              <button
                type="button"
                onClick={signOut}
                title="Cerrar sesión"
                className="rounded-full border border-white/15 p-2 text-zinc-400 transition hover:border-white/40 hover:text-white"
              >
                <LogOut className="h-3.5 w-3.5" />
              </button>
            </>
          ) : (
            <Link href="/login" className="pill-outline px-4 py-1.5 text-xs">
              Acceso
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          )}
        </div>

        {/* Mobile menu button */}
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-label="Abrir menú"
          className="rounded-full border border-white/20 bg-[#0d1016] p-2.5 text-white transition hover:border-white/40 md:hidden"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="max-h-[calc(100dvh-4rem)] overflow-y-auto border-t border-white/10 bg-[#07080b]/98 md:hidden">
          <div className="flex flex-col gap-1 px-5 py-5">
            {NAV_LINKS.map((link) => {
              const active = isActive(link.href);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setMobileOpen(false)}
                  className={`rounded-lg px-2 py-2.5 text-sm font-medium ${
                    active
                      ? 'bg-white/[0.04] text-white'
                      : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  {link.label}
                </Link>
              );
            })}

            <div className="mt-4 flex flex-col gap-2.5 border-t border-white/10 pt-4">
              {user && profile ? (
                <>
                  {profile.role === 'admin' &&
                    profile.status === 'approved' && (
                      <Link
                        href="/admin"
                        onClick={() => setMobileOpen(false)}
                        className="pill-outline py-2.5 text-xs"
                      >
                        Panel Admin
                      </Link>
                    )}
                  <Link
                    href={`/players/${profile.id}`}
                    onClick={() => setMobileOpen(false)}
                    className="pill-outline py-2.5 text-xs"
                  >
                    Mi Perfil ({profile.gamertag})
                  </Link>
                  <button
                    type="button"
                    onClick={() => {
                      setMobileOpen(false);
                      signOut();
                    }}
                    className="rounded-full border border-white/15 py-2.5 text-xs text-zinc-400"
                  >
                    Cerrar Sesión
                  </button>
                </>
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  <Link
                    href="/login"
                    onClick={() => setMobileOpen(false)}
                    className="pill-outline py-2.5 text-xs"
                  >
                    Acceso
                  </Link>
                  <Link
                    href="/register"
                    onClick={() => setMobileOpen(false)}
                    className="pill-primary py-2.5 text-xs"
                  >
                    Unirse
                  </Link>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
