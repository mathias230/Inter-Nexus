'use client';

import Link from 'next/link';
import {
  ArrowRight,
  ChevronRight,
  Film,
  Trophy as TrophyIcon,
} from 'lucide-react';
import type {
  ClubSettings,
  League,
  Match,
  MediaGalleryItem,
  Trophy,
} from '@/types/database';
import { ClubCrest } from './ClubCrest';
import { CountdownClock } from './CountdownClock';

interface HomeViewProps {
  settings: ClubSettings | null;
  nextMatch: Match | null;
  recentMatches: Match[];
  leagues: League[];
  trophies: Trophy[];
  featuredMedia: MediaGalleryItem[];
  squadCount: number;
}

export function HomeView({
  settings,
  nextMatch,
  recentMatches,
  leagues,
  trophies,
  featuredMedia,
  squadCount,
}: HomeViewProps) {
  return (
    <div className="mx-auto w-full max-w-7xl space-y-16 overflow-x-clip px-4 pb-16 sm:space-y-20 sm:px-6 lg:space-y-24 lg:px-8 lg:pb-20">
      {/* QUIET LUXURY EDITORIAL HERO + FLOATING NEXT MATCH TELEMETRY */}
      <section className="relative pt-6 sm:pt-10 lg:pt-14">
        <div className="grid items-center gap-8 md:grid-cols-12 md:gap-8 lg:gap-12">
          <div className="min-w-0 space-y-5 sm:space-y-6 md:col-span-6 lg:col-span-7">
            <div className="inline-flex max-w-full items-center gap-2.5 rounded-full border border-white/10 bg-white/[0.02] px-3.5 py-1.5 text-xs text-zinc-300">
              <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#4f8bff]" />
              <span className="truncate">
                Clubes Pro 11v11 · Est. {settings?.founded_year ?? 2023}
              </span>
            </div>

            <div className="flex min-w-0 items-center gap-3.5 sm:gap-4">
              <ClubCrest size="md" showOrbit className="shrink-0" />
              <div className="min-w-0 flex-1">
                <p className="text-[11px] uppercase tracking-[0.22em] text-zinc-500">
                  Milano Eternal
                </p>
                <p className="break-words text-sm font-medium leading-snug text-zinc-200">
                  {settings?.tagline || 'La Hermandad de la Serpiente Azul'}
                </p>
              </div>
            </div>

            <h1 className="text-[2rem] font-light leading-[1.08] tracking-[-0.025em] text-white sm:text-4xl md:text-[2.6rem] lg:text-[3.5rem]">
              Precisión táctica.
              <span className="font-serif-editorial block italic text-[#d4bf92]">
                Elegancia en la cancha.
              </span>
            </h1>

            <p className="max-w-xl text-sm leading-relaxed text-zinc-400">
              {settings?.manifesto ||
                'Plataforma oficial de InterXI FC. Historia del club, vitrina de trofeos, ligas en curso, calendario adaptado a tu zona horaria y telemetría individual por partido.'}
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link
                href="/matches"
                className="pill-primary w-full px-6 py-3 text-xs sm:w-auto"
              >
                Explorar Partidos
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
              <Link
                href="/squad"
                className="pill-outline w-full px-6 py-3 text-xs sm:w-auto"
              >
                Plantilla ({squadCount})
              </Link>
            </div>
          </div>

          {/* Right Next Match Telemetry Card */}
          <div className="min-w-0 md:col-span-6 lg:col-span-5">
            {nextMatch ? (
              <Link
                href={`/matches/${nextMatch.id}`}
                className="editorial-card editorial-card-hover group block space-y-5 p-5 sm:space-y-6 sm:p-7"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.07] pb-4">
                  <span className="text-xs font-medium uppercase tracking-wider text-[#4f8bff]">
                    Próximo Compromiso
                  </span>
                  <span className="font-tabular text-xs text-zinc-400">
                    {nextMatch.league?.name || 'Oficial'}
                  </span>
                </div>

                <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-3">
                  <div className="min-w-0">
                    <p className="text-xs text-zinc-500">
                      {nextMatch.is_home ? 'Local' : 'Visitante'}
                    </p>
                    <p className="mt-0.5 truncate text-base font-semibold text-white transition group-hover:text-[#4f8bff] sm:text-lg">
                      InterXI FC
                    </p>
                  </div>
                  <div className="font-tabular shrink-0 rounded-full border border-white/10 px-3 py-1 text-xs text-zinc-400">
                    VS
                  </div>
                  <div className="min-w-0 text-right">
                    <p className="text-xs text-zinc-500">
                      {nextMatch.is_home ? 'Visitante' : 'Local'}
                    </p>
                    <p className="mt-0.5 truncate text-base font-semibold text-white transition group-hover:text-[#4f8bff] sm:text-lg">
                      {nextMatch.opponent_name}
                    </p>
                  </div>
                </div>

                <CountdownClock
                  scheduledAt={nextMatch.scheduled_at}
                  status={nextMatch.status}
                  compact
                />

                <div className="flex items-center justify-between gap-2 border-t border-white/[0.07] pt-4 text-xs text-zinc-400">
                  <span className="min-w-0 flex-1 truncate">
                    Formación {nextMatch.formation} ·{' '}
                    {nextMatch.venue || 'EA FC Clubes Pro'}
                  </span>
                  <ArrowRight className="h-4 w-4 shrink-0 text-zinc-500 transition group-hover:translate-x-1 group-hover:text-white" />
                </div>
              </Link>
            ) : (
              <div className="editorial-card space-y-5 p-5 sm:space-y-6 sm:p-7">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.07] pb-4">
                  <span className="text-xs font-medium uppercase tracking-wider text-[#4f8bff]">
                    Próximo Compromiso
                  </span>
                  <span className="font-tabular text-xs text-zinc-400">
                    Oficial
                  </span>
                </div>
                <div className="space-y-4 py-4">
                  <p className="text-sm text-zinc-400">
                    No hay partidos pendientes programados en este momento.
                  </p>
                  <Link
                    href="/matches"
                    className="pill-outline px-5 py-2 text-xs"
                  >
                    Ver Historial
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* 01 // COMPETICIONES */}
      <section className="space-y-6 sm:space-y-7">
        <div className="flex items-end justify-between gap-4 border-b border-white/[0.07] pb-4">
          <div>
            <p className="text-xs uppercase tracking-[0.22em] text-zinc-500">
              Competiciones
            </p>
            <h2 className="mt-1 text-2xl font-light text-white sm:text-3xl">
              Ligas y Torneos
            </h2>
          </div>
          <Link
            href="/club"
            className="inline-flex shrink-0 items-center gap-1 text-xs text-zinc-400 transition hover:text-white"
          >
            Ver detalle <ChevronRight className="h-4 w-4" />
          </Link>
        </div>

        {leagues.length === 0 ? (
          <div className="editorial-card p-8 text-center text-xs text-zinc-500">
            Aún no hay ligas registradas en Supabase.
          </div>
        ) : leagues.length === 1 ? (
          <div className="editorial-card editorial-card-hover flex flex-col justify-between gap-6 p-5 sm:p-6 md:flex-row md:items-center">
            <div className="min-w-0 space-y-1.5">
              <div className="flex items-center gap-3">
                <span className="text-xs text-zinc-500">
                  {leagues[0].season}
                </span>
                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-300">
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      leagues[0].status === 'active'
                        ? 'bg-[#4f8bff]'
                        : leagues[0].status === 'completed'
                        ? 'bg-[#d4bf92]'
                        : 'bg-zinc-600'
                    }`}
                  />
                  {leagues[0].status === 'active'
                    ? 'En curso'
                    : leagues[0].status === 'completed'
                    ? 'Finalizada'
                    : 'Próxima'}
                </span>
              </div>
              <h3 className="text-xl font-medium text-white">
                {leagues[0].name}
              </h3>
              <p className="text-xs text-zinc-400">
                {leagues[0].division || 'Clubes Pro 11v11'}
                {leagues[0].description ? ` · ${leagues[0].description}` : ''}
              </p>
            </div>

            <div className="font-tabular grid grid-cols-5 gap-4 border-t border-white/[0.07] pt-4 text-center text-xs md:min-w-[340px] md:border-l md:border-t-0 md:pl-8 md:pt-0">
              <div>
                <div className="text-base font-semibold text-[#d4bf92]">
                  #{leagues[0].current_position ?? '-'}
                </div>
                <div className="mt-0.5 text-[10px] text-zinc-500">POS</div>
              </div>
              <div>
                <div className="text-base font-semibold text-white">
                  {leagues[0].played}
                </div>
                <div className="mt-0.5 text-[10px] text-zinc-500">PJ</div>
              </div>
              <div>
                <div className="text-base font-semibold text-zinc-200">
                  {leagues[0].won}
                </div>
                <div className="mt-0.5 text-[10px] text-zinc-500">G</div>
              </div>
              <div>
                <div className="text-base font-semibold text-zinc-400">
                  {leagues[0].drawn}
                </div>
                <div className="mt-0.5 text-[10px] text-zinc-500">E</div>
              </div>
              <div>
                <div className="text-base font-semibold text-white">
                  {leagues[0].points}
                </div>
                <div className="mt-0.5 text-[10px] text-zinc-500">PTS</div>
              </div>
            </div>
          </div>
        ) : (
          <div
            className={`grid grid-cols-1 gap-5 ${
              leagues.length === 2
                ? 'md:grid-cols-2'
                : 'md:grid-cols-2 xl:grid-cols-3'
            }`}
          >
            {leagues.slice(0, 3).map((league) => (
              <div
                key={league.id}
                className="editorial-card editorial-card-hover flex flex-col justify-between p-5 sm:p-6"
              >
                <div>
                  <div className="mb-4 flex items-center justify-between">
                    <span className="text-xs text-zinc-500">
                      {league.season}
                    </span>
                    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-300">
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${
                          league.status === 'active'
                            ? 'bg-[#4f8bff]'
                            : league.status === 'completed'
                            ? 'bg-[#d4bf92]'
                            : 'bg-zinc-600'
                        }`}
                      />
                      {league.status === 'active'
                        ? 'En curso'
                        : league.status === 'completed'
                        ? 'Finalizada'
                        : 'Próxima'}
                    </span>
                  </div>
                  <h3 className="text-lg font-medium text-white">
                    {league.name}
                  </h3>
                  <p className="mt-1 text-xs text-zinc-400">
                    {league.division || 'Clubes Pro 11v11'}
                  </p>
                </div>

                <div className="font-tabular mt-6 grid grid-cols-5 border-t border-white/[0.07] pt-4 text-center text-xs">
                  <div>
                    <div className="font-semibold text-[#d4bf92]">
                      #{league.current_position ?? '-'}
                    </div>
                    <div className="mt-0.5 text-[10px] text-zinc-500">POS</div>
                  </div>
                  <div>
                    <div className="font-semibold text-white">
                      {league.played}
                    </div>
                    <div className="mt-0.5 text-[10px] text-zinc-500">PJ</div>
                  </div>
                  <div>
                    <div className="font-semibold text-zinc-200">
                      {league.won}
                    </div>
                    <div className="mt-0.5 text-[10px] text-zinc-500">G</div>
                  </div>
                  <div>
                    <div className="font-semibold text-zinc-400">
                      {league.drawn}
                    </div>
                    <div className="mt-0.5 text-[10px] text-zinc-500">E</div>
                  </div>
                  <div>
                    <div className="font-semibold text-white">
                      {league.points}
                    </div>
                    <div className="mt-0.5 text-[10px] text-zinc-500">PTS</div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* 02 // ÚLTIMOS RESULTADOS & 03 // TROFEOS */}
      <div className="grid gap-10 lg:grid-cols-12 lg:gap-12">
        <section className="min-w-0 space-y-5 lg:col-span-7">
          <div className="flex items-end justify-between gap-4 border-b border-white/[0.07] pb-4">
            <div>
              <p className="text-xs uppercase tracking-[0.22em] text-zinc-500">
                Resultados
              </p>
              <h2 className="mt-1 text-2xl font-light text-white">
                Últimos Partidos
              </h2>
            </div>
            <Link
              href="/matches"
              className="inline-flex shrink-0 items-center gap-1 text-xs text-zinc-400 transition hover:text-white"
            >
              Todos <ChevronRight className="h-4 w-4" />
            </Link>
          </div>

          {recentMatches.length === 0 ? (
            <div className="editorial-card p-6 text-xs text-zinc-500">
              Aún no hay partidos finalizados.
            </div>
          ) : (
            <div className="divide-y divide-white/[0.06] border-b border-white/[0.06]">
              {recentMatches.map((m) => {
                const win = m.interxi_score > m.opponent_score;
                const draw = m.interxi_score === m.opponent_score;
                return (
                  <Link
                    key={m.id}
                    href={`/matches/${m.id}`}
                    className="group flex items-center justify-between gap-3 rounded-lg px-2 py-4 transition hover:bg-white/[0.02]"
                  >
                    <div className="flex min-w-0 items-center gap-3 sm:gap-4">
                      <span
                        className={`font-tabular shrink-0 text-xs font-semibold ${
                          win
                            ? 'text-[#4f8bff]'
                            : draw
                            ? 'text-zinc-400'
                            : 'text-zinc-600'
                        }`}
                      >
                        {win ? 'V' : draw ? 'E' : 'D'}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate font-medium text-white transition group-hover:text-[#4f8bff]">
                          InterXI FC <span className="text-zinc-500">vs</span>{' '}
                          {m.opponent_name}
                        </p>
                        <p className="truncate text-xs text-zinc-500">
                          {m.league?.name || 'Oficial'} · {m.formation}
                        </p>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-3 sm:gap-4">
                      <span className="font-tabular text-base font-semibold text-white">
                        {m.interxi_score} : {m.opponent_score}
                      </span>
                      <ArrowRight className="h-4 w-4 text-zinc-600 transition group-hover:translate-x-1 group-hover:text-white" />
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </section>

        <section className="min-w-0 space-y-5 lg:col-span-5">
          <div className="flex items-end justify-between gap-4 border-b border-white/[0.07] pb-4">
            <div>
              <p className="text-xs uppercase tracking-[0.22em] text-zinc-500">
                Palmarés
              </p>
              <h2 className="mt-1 text-2xl font-light text-white">Trofeos</h2>
            </div>
            <Link
              href="/club"
              className="inline-flex shrink-0 items-center gap-1 text-xs text-zinc-400 transition hover:text-white"
            >
              Vitrina <ChevronRight className="h-4 w-4" />
            </Link>
          </div>

          {trophies.length === 0 ? (
            <div className="editorial-card p-6 text-xs text-zinc-500">
              Aún no hay trofeos registrados.
            </div>
          ) : (
            <div className="space-y-3">
              {trophies.slice(0, 3).map((t) => (
                <div
                  key={t.id}
                  className="editorial-card flex items-center gap-4 p-4"
                >
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-[#d4bf92]/30 bg-[#d4bf92]/10 text-[#d4bf92]">
                    {t.image_url ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={t.image_url}
                        alt={t.title}
                        loading="lazy"
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <TrophyIcon className="h-4 w-4" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-white">
                      {t.title}
                    </p>
                    <p className="truncate text-xs text-zinc-500">
                      {t.competition} · {t.season}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* 04 // GALERÍA MULTIMEDIA */}
      <section className="space-y-6 sm:space-y-7">
        <div className="flex items-end justify-between gap-4 border-b border-white/[0.07] pb-4">
          <div>
            <p className="text-xs uppercase tracking-[0.22em] text-zinc-500">
              Archivo Visual
            </p>
            <h2 className="mt-1 text-2xl font-light text-white">
              Galería del Club
            </h2>
          </div>
          <Link
            href="/gallery"
            className="inline-flex shrink-0 items-center gap-1 text-xs text-zinc-400 transition hover:text-white"
          >
            Abrir archivo <ChevronRight className="h-4 w-4" />
          </Link>
        </div>

        {featuredMedia.length === 0 ? (
          <div className="editorial-card flex flex-wrap items-center justify-between gap-4 p-6">
            <p className="text-xs text-zinc-400">
              Sube fotos y videos del club desde la Galería (alojados en
              Cloudinary).
            </p>
            <Link href="/gallery" className="pill-outline px-4 py-2 text-xs">
              Ir a Galería
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {featuredMedia.slice(0, 6).map((item) => (
              <Link
                key={item.id}
                href="/gallery"
                className="editorial-card editorial-card-hover group relative aspect-video overflow-hidden"
              >
                {item.media_type === 'video' ? (
                  <>
                    <video
                      src={item.url}
                      muted
                      playsInline
                      preload="metadata"
                      className="h-full w-full object-cover opacity-85 transition duration-500 group-hover:scale-105"
                    />
                    <span className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full border border-white/15 bg-[#07080b]/85 px-2.5 py-0.5 font-mono text-[10px] text-white">
                      <Film className="h-3 w-3 text-[#4f8bff]" /> Video
                    </span>
                  </>
                ) : (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={item.url}
                    alt={item.title}
                    loading="lazy"
                    className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                  />
                )}
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#07080b] via-[#07080b]/75 to-transparent p-4">
                  <p className="truncate text-xs font-medium text-white">
                    {item.title}
                  </p>
                  <p className="text-[11px] uppercase tracking-wider text-zinc-400">
                    {item.category}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
