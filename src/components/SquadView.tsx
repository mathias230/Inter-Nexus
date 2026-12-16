'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { Award, Crown, Search, Target, TrendingUp, Users } from 'lucide-react';
import type { Profile, PlayerCareerAggregates } from '@/types/database';
import { PlayerCard } from './PlayerCard';

interface SquadViewProps {
  players: Profile[];
  aggregatesByPlayer: Record<string, PlayerCareerAggregates>;
}

const LINE_GROUPS: Record<string, string[]> = {
  all: [],
  gk: ['POR'],
  def: ['DFC', 'LI', 'LD'],
  mid: ['MCD', 'MC', 'MI', 'MD', 'MCO'],
  att: ['EI', 'ED', 'SD', 'DC'],
};

export function SquadView({ players, aggregatesByPlayer }: SquadViewProps) {
  const [group, setGroup] = useState<string>('all');
  const [query, setQuery] = useState('');

  const leaders = useMemo(() => {
    const active = players
      .map((p) => ({
        player: p,
        stats: aggregatesByPlayer[p.id],
      }))
      .filter((entry) => entry.stats && entry.stats.matchesPlayed > 0);

    if (!active.length) return null;

    const topScorer = [...active].sort(
      (a, b) => b.stats.totalGoals - a.stats.totalGoals
    )[0];
    const topAssist = [...active].sort(
      (a, b) => b.stats.totalAssists - a.stats.totalAssists
    )[0];
    const topRating = [...active].sort(
      (a, b) => b.stats.avgRating - a.stats.avgRating
    )[0];
    const topMvp = [...active].sort(
      (a, b) => b.stats.mvpCount - a.stats.mvpCount
    )[0];

    return [
      {
        label: 'Goleador',
        value: String(topScorer.stats.totalGoals),
        unit: 'Goles',
        player: topScorer.player,
        icon: Target,
        accent: 'text-[#4f8bff]',
      },
      {
        label: 'Asistidor',
        value: String(topAssist.stats.totalAssists),
        unit: 'Asistencias',
        player: topAssist.player,
        icon: TrendingUp,
        accent: 'text-[#4f8bff]',
      },
      {
        label: 'Mejor Media',
        value: topRating.stats.avgRating.toFixed(1),
        unit: 'Valoración',
        player: topRating.player,
        icon: Award,
        accent: 'text-white',
      },
      {
        label: 'Más MVPs',
        value: String(topMvp.stats.mvpCount),
        unit: 'Premios',
        player: topMvp.player,
        icon: Crown,
        accent: 'text-[#d4bf92]',
      },
    ];
  }, [players, aggregatesByPlayer]);

  const filtered = useMemo(() => {
    return players.filter((p) => {
      const inGroup =
        group === 'all' ||
        (LINE_GROUPS[group] || []).includes(p.primary_position);
      const q = query.trim().toLowerCase();
      const matchesQ =
        !q ||
        p.gamertag.toLowerCase().includes(q) ||
        (p.full_name || '').toLowerCase().includes(q) ||
        p.primary_position.toLowerCase().includes(q);
      return inGroup && matchesQ;
    });
  }, [players, group, query]);

  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-8 sm:space-y-10 sm:px-6 sm:py-10 lg:px-8">
      <div className="flex flex-col justify-between gap-4 border-b border-white/[0.07] pb-6 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs uppercase tracking-[0.24em] text-zinc-500">
            Primer Equipo · Roster
          </p>
          <h1 className="mt-1 text-3xl font-light text-white sm:text-4xl">
            Plantilla Oficial
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-zinc-400">
            {players.length} jugadores oficiales. Haz clic en cualquier carta para entrar a su perfil y estadísticas.
          </p>
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-500" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar gamertag o posición..."
            className="w-full rounded-full border border-white/15 bg-[#0d1016] py-2.5 pl-9 pr-4 text-xs text-white placeholder:text-zinc-500 focus:border-[#4f8bff]/60 focus:outline-none sm:py-2"
          />
        </div>
      </div>

      {/* Club Statistical Leaders (shown once matches have stats) */}
      {leaders && (
        <section className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          {leaders.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.label}
                href={`/players/${item.player.id}`}
                className="editorial-card editorial-card-hover flex items-center justify-between gap-3 p-4"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 text-[11px] uppercase tracking-wider text-zinc-500">
                    <Icon className={`h-3.5 w-3.5 shrink-0 ${item.accent}`} />
                    {item.label}
                  </div>
                  <p className="mt-1 truncate text-sm font-medium text-white">
                    {item.player.gamertag}
                  </p>
                  <p className="text-[11px] text-zinc-500">{item.unit}</p>
                </div>
                <div
                  className={`font-tabular shrink-0 text-2xl font-light ${item.accent}`}
                >
                  {item.value}
                </div>
              </Link>
            );
          })}
        </section>
      )}

      <div className="flex flex-wrap gap-2">
        {[
          { id: 'all', label: 'Todos' },
          { id: 'gk', label: 'Porteros' },
          { id: 'def', label: 'Defensas' },
          { id: 'mid', label: 'Medios' },
          { id: 'att', label: 'Delanteros' },
        ].map((btn) => (
          <button
            key={btn.id}
            type="button"
            onClick={() => setGroup(btn.id)}
            className={
              group === btn.id
                ? 'pill-primary px-4 py-1.5 text-xs'
                : 'pill-outline px-4 py-1.5 text-xs'
            }
          >
            {btn.label}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="editorial-card flex flex-col items-center justify-center gap-2 p-10 text-center sm:p-12">
          <Users className="h-7 w-7 text-zinc-600" />
          <p className="text-sm font-medium text-zinc-300">
            No se encontraron jugadores con este filtro.
          </p>
          <p className="text-xs text-zinc-500">
            Los jugadores nuevos aparecen aquí tras ser aprobados por el Admin.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {filtered.map((player) => (
            <PlayerCard
              key={player.id}
              player={player}
              aggregates={aggregatesByPlayer[player.id]}
            />
          ))}
        </div>
      )}
    </div>
  );
}
