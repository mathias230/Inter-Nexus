'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  Lock,
  Radio,
  Unlock,
} from 'lucide-react';
import type { League, Match } from '@/types/database';
import { CountdownClock } from './CountdownClock';

interface MatchesHubProps {
  matches: Match[];
  leagues: League[];
}

export function MatchesHub({ matches, leagues }: MatchesHubProps) {
  const [tab, setTab] = useState<'upcoming' | 'finished'>('upcoming');
  const [leagueFilter, setLeagueFilter] = useState<string>('all');

  const filtered = useMemo(() => {
    return matches.filter((m) => {
      const matchesTab =
        tab === 'upcoming'
          ? m.status === 'scheduled' ||
            m.status === 'live' ||
            m.status === 'postponed'
          : m.status === 'finished';

      const matchesLeague =
        leagueFilter === 'all' || m.league_id === leagueFilter;

      return matchesTab && matchesLeague;
    });
  }, [matches, tab, leagueFilter]);

  const upcomingCount = matches.filter(
    (m) =>
      m.status === 'scheduled' ||
      m.status === 'live' ||
      m.status === 'postponed'
  ).length;
  const finishedCount = matches.filter((m) => m.status === 'finished').length;

  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-8 sm:space-y-10 sm:px-6 sm:py-10 lg:px-8">
      <div className="flex flex-col justify-between gap-4 border-b border-white/[0.07] pb-6 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs uppercase tracking-[0.24em] text-zinc-500">
            Calendario &amp; Estadísticas
          </p>
          <h1 className="mt-1 text-3xl font-light text-white sm:text-4xl">
            Partidos
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-zinc-400">
            Hora adaptada automáticamente a tu zona horaria. Entra a cualquier partido para ver la alineación y estadísticas individuales.
          </p>
        </div>

        <select
          value={leagueFilter}
          onChange={(e) => setLeagueFilter(e.target.value)}
          className="w-full rounded-full border border-white/15 bg-[#0d1016] px-4 py-2.5 text-xs text-zinc-200 focus:border-[#4f8bff]/60 focus:outline-none sm:w-auto sm:py-2"
        >
          <option value="all">Todas las ligas</option>
          {leagues.map((l) => (
            <option key={l.id} value={l.id}>
              {l.name} ({l.season})
            </option>
          ))}
        </select>
      </div>

      {/* Minimal Pill Switcher */}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setTab('upcoming')}
          className={
            tab === 'upcoming'
              ? 'pill-primary px-5 py-2 text-xs'
              : 'pill-outline px-5 py-2 text-xs'
          }
        >
          <CalendarClock className="h-3.5 w-3.5" />
          Pendientes ({upcomingCount})
        </button>
        <button
          type="button"
          onClick={() => setTab('finished')}
          className={
            tab === 'finished'
              ? 'pill-primary px-5 py-2 text-xs'
              : 'pill-outline px-5 py-2 text-xs'
          }
        >
          <CheckCircle2 className="h-3.5 w-3.5" />
          Jugados ({finishedCount})
        </button>
      </div>

      {filtered.length === 0 ? (
        <div className="editorial-card p-10 text-center text-sm text-zinc-500 sm:p-12">
          No hay partidos en esta categoría todavía.
        </div>
      ) : (
        <div
          className={`grid grid-cols-1 gap-5 ${
            filtered.length === 1 ? '' : 'md:grid-cols-2'
          }`}
        >
          {filtered.map((match) => {
            const isWin = match.interxi_score > match.opponent_score;
            const isDraw = match.interxi_score === match.opponent_score;

            return (
              <Link
                key={match.id}
                href={`/matches/${match.id}`}
                className="editorial-card editorial-card-hover group flex h-full flex-col justify-between gap-5 p-5 sm:gap-6 sm:p-6"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="truncate text-xs uppercase tracking-[0.16em] text-zinc-400">
                    {match.league?.name || 'Amistoso Oficial'}
                  </span>

                  <div className="flex shrink-0 items-center gap-2">
                    {match.status === 'live' && (
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-[#4f8bff]/40 bg-[#4f8bff]/10 px-2.5 py-0.5 font-mono text-[11px] text-[#8cb5ff]">
                        <Radio className="h-3 w-3 animate-pulse" /> VIVO
                      </span>
                    )}
                    {match.status === 'finished' && (
                      <span className="inline-flex items-center gap-1.5 text-xs text-zinc-400">
                        {match.is_locked ? (
                          <>
                            <Lock className="h-3.5 w-3.5 text-zinc-500" /> Cerrado
                          </>
                        ) : (
                          <>
                            <Unlock className="h-3.5 w-3.5 text-[#4f8bff]" /> Stats abiertas
                          </>
                        )}
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-between gap-4">
                  <div className="flex min-w-0 items-center gap-3.5">
                    {match.opponent_logo_url && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={match.opponent_logo_url}
                        alt={match.opponent_name}
                        loading="lazy"
                        className="h-10 w-10 shrink-0 rounded-full border border-white/15 bg-[#07080b] object-cover"
                      />
                    )}
                    <div className="min-w-0">
                      <p className="text-xs uppercase tracking-wider text-zinc-500">
                        {match.is_home ? 'Local' : 'Visitante'} · {match.formation}
                      </p>
                      <h3 className="mt-1 truncate text-lg font-medium text-white transition group-hover:text-[#4f8bff] sm:text-2xl">
                        InterXI FC <span className="text-zinc-500">vs</span>{' '}
                        {match.opponent_name}
                      </h3>
                      <p className="mt-1 truncate text-xs text-zinc-500">
                        {match.venue || 'EA FC Clubes Pro'}
                      </p>
                    </div>
                  </div>

                  {match.status === 'finished' ? (
                    <div
                      className={`font-tabular shrink-0 rounded-xl border px-3 py-1.5 text-xl font-light sm:px-4 sm:py-2 sm:text-2xl ${
                        isWin
                          ? 'border-[#4f8bff]/40 bg-[#4f8bff]/5 text-white'
                          : isDraw
                          ? 'border-white/15 text-zinc-300'
                          : 'border-white/10 text-zinc-500'
                      }`}
                    >
                      {match.interxi_score} : {match.opponent_score}
                    </div>
                  ) : (
                    <ArrowRight className="h-5 w-5 shrink-0 text-zinc-500 transition group-hover:translate-x-1 group-hover:text-white" />
                  )}
                </div>

                <CountdownClock
                  scheduledAt={match.scheduled_at}
                  status={match.status}
                  compact
                />
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
