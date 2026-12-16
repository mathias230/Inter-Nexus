'use client';

import { Award, History, Trophy as TrophyIcon } from 'lucide-react';
import type {
  ClubHistoryItem,
  ClubSettings,
  League,
  Trophy,
} from '@/types/database';
import { ClubCrest } from './ClubCrest';

interface ClubShowcaseProps {
  settings: ClubSettings | null;
  history: ClubHistoryItem[];
  trophies: Trophy[];
  leagues: League[];
}

export function ClubShowcase({
  settings,
  history,
  trophies,
  leagues,
}: ClubShowcaseProps) {
  return (
    <div className="mx-auto max-w-7xl space-y-14 px-4 py-8 sm:space-y-20 sm:px-6 sm:py-10 lg:px-8">
      {/* Manifesto Hero */}
      <section className="grid items-center gap-8 border-b border-white/[0.07] pb-12 lg:grid-cols-12 lg:gap-10 lg:pb-14">
        <div className="flex min-w-0 justify-center lg:col-span-4">
          <ClubCrest size="xl" showOrbit />
        </div>
        <div className="min-w-0 space-y-4 text-center lg:col-span-8 lg:text-left">
          <p className="text-xs uppercase tracking-[0.24em] text-zinc-500">
            Fundado en {settings?.founded_year ?? 2023} · Milano Eternal
          </p>
          <h1 className="text-3xl font-light text-white sm:text-5xl">
            Historia{' '}
            <span className="font-serif-editorial italic text-[#d4bf92]">
              &amp; Gloria
            </span>
          </h1>
          <p className="text-xs uppercase tracking-[0.22em] text-[#4f8bff]">
            {settings?.tagline || 'La Hermandad de la Serpiente Azul'}
          </p>
          <p className="mx-auto max-w-2xl text-sm leading-relaxed text-zinc-400 sm:text-base lg:mx-0">
            {settings?.manifesto ||
              'InterXI FC representa la unión entre disciplina táctica y ambición competitiva en EA FC Clubes Pro.'}
          </p>
        </div>
      </section>

      {/* Trophies */}
      <section className="space-y-6 sm:space-y-8">
        <div className="flex items-center gap-3 border-b border-white/[0.07] pb-4">
          <TrophyIcon className="h-5 w-5 shrink-0 text-[#d4bf92]" />
          <div>
            <p className="text-xs uppercase tracking-[0.22em] text-zinc-500">
              Vitrina Oficial
            </p>
            <h2 className="mt-0.5 text-2xl font-light text-white">
              Trofeos y Títulos ({trophies.length})
            </h2>
          </div>
        </div>

        {trophies.length === 0 ? (
          <div className="editorial-card p-8 text-sm text-zinc-500">
            Aún no hay trofeos registrados en Supabase.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {trophies.map((trophy) => (
              <div
                key={trophy.id}
                className="editorial-card editorial-card-hover flex flex-col justify-between p-5 sm:p-6"
              >
                <div className="space-y-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-[#d4bf92]/30 bg-[#d4bf92]/10 text-[#d4bf92]">
                      {trophy.image_url ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={trophy.image_url}
                          alt={trophy.title}
                          loading="lazy"
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <Award className="h-5 w-5" />
                      )}
                    </div>
                    <span className="font-tabular rounded-full border border-white/15 px-3 py-0.5 text-xs text-zinc-300">
                      {trophy.season}
                    </span>
                  </div>

                  <div>
                    <h3 className="text-lg font-medium text-white">
                      {trophy.title}
                    </h3>
                    <p className="mt-0.5 text-xs text-[#d4bf92]">
                      {trophy.competition}
                    </p>
                  </div>

                  {trophy.description && (
                    <p className="text-xs leading-relaxed text-zinc-400">
                      {trophy.description}
                    </p>
                  )}
                </div>

                {trophy.awarded_date && (
                  <p className="font-tabular mt-5 border-t border-white/[0.07] pt-3 text-xs text-zinc-500">
                    Conquistado el {trophy.awarded_date}
                  </p>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Leagues */}
      <section className="space-y-6 sm:space-y-8">
        <div className="border-b border-white/[0.07] pb-4">
          <p className="text-xs uppercase tracking-[0.22em] text-zinc-500">
            Frentes Competitivos
          </p>
          <h2 className="mt-1 text-2xl font-light text-white">
            Ligas de InterXI FC
          </h2>
        </div>

        {leagues.length === 0 ? (
          <div className="editorial-card p-8 text-sm text-zinc-500">
            No hay ligas registradas todavía.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
            {leagues.map((league) => (
              <div key={league.id} className="editorial-card space-y-4 p-5 sm:p-6">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate text-xs uppercase tracking-wider text-zinc-500">
                      {league.season} · {league.division || 'Pro Clubs'}
                    </p>
                    <h3 className="mt-1 truncate text-lg font-medium text-white">
                      {league.name}
                    </h3>
                  </div>
                  <span className="shrink-0 text-xs font-medium text-[#4f8bff]">
                    {league.status === 'active'
                      ? 'Activa'
                      : league.status === 'completed'
                      ? 'Finalizada'
                      : 'Próxima'}
                  </span>
                </div>

                {league.description && (
                  <p className="text-xs text-zinc-400">{league.description}</p>
                )}

                <div className="font-tabular grid grid-cols-6 border-t border-white/[0.07] pt-3 text-center text-xs">
                  <div>
                    <div className="font-semibold text-[#d4bf92]">
                      #{league.current_position ?? '-'}
                    </div>
                    <div className="text-[10px] text-zinc-500">POS</div>
                  </div>
                  <div>
                    <div className="font-semibold text-white">
                      {league.played}
                    </div>
                    <div className="text-[10px] text-zinc-500">PJ</div>
                  </div>
                  <div>
                    <div className="font-semibold text-zinc-200">
                      {league.won}
                    </div>
                    <div className="text-[10px] text-zinc-500">G</div>
                  </div>
                  <div>
                    <div className="font-semibold text-zinc-400">
                      {league.drawn}
                    </div>
                    <div className="text-[10px] text-zinc-500">E</div>
                  </div>
                  <div>
                    <div className="font-semibold text-zinc-500">
                      {league.lost}
                    </div>
                    <div className="text-[10px] text-zinc-500">P</div>
                  </div>
                  <div>
                    <div className="font-semibold text-white">
                      {league.points}
                    </div>
                    <div className="text-[10px] text-zinc-500">PTS</div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Club History Timeline */}
      <section className="space-y-6 sm:space-y-8">
        <div className="flex items-center gap-3 border-b border-white/[0.07] pb-4">
          <History className="h-5 w-5 shrink-0 text-[#4f8bff]" />
          <div>
            <p className="text-xs uppercase tracking-[0.22em] text-zinc-500">
              Crónica Oficial
            </p>
            <h2 className="mt-0.5 text-2xl font-light text-white">
              Línea Temporal
            </h2>
          </div>
        </div>

        {history.length === 0 ? (
          <div className="editorial-card p-8 text-sm text-zinc-500">
            No hay hitos históricos cargados en Supabase.
          </div>
        ) : (
          <div className="relative space-y-6 border-l border-white/15 pl-5 sm:pl-8">
            {history.map((item) => (
              <div key={item.id} className="editorial-card relative p-5 sm:p-6">
                <span className="absolute -left-[25px] top-6 h-2.5 w-2.5 rounded-full border border-[#4f8bff] bg-[#07080b] sm:-left-[37px] sm:top-7" />

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-tabular text-xs uppercase tracking-wider text-[#4f8bff]">
                    {item.era_label}
                  </span>
                  {item.highlight_stat && (
                    <span className="rounded-full border border-white/15 px-3 py-0.5 text-xs text-zinc-300">
                      {item.highlight_stat}
                    </span>
                  )}
                </div>

                <h3 className="mt-2 text-xl font-medium text-white">
                  {item.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-zinc-400">
                  {item.description}
                </p>

                {item.media_url && (
                  <div className="mt-4 overflow-hidden rounded-xl border border-white/10">
                    {item.media_type === 'video' ? (
                      <video
                        src={item.media_url}
                        controls
                        preload="metadata"
                        className="max-h-72 w-full bg-black object-cover"
                      />
                    ) : (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={item.media_url}
                        alt={item.title}
                        loading="lazy"
                        className="max-h-72 w-full object-cover"
                      />
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
