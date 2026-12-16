'use client';

import Link from 'next/link';
import { ArrowRight, Crown } from 'lucide-react';
import type { Profile, PlayerCareerAggregates } from '@/types/database';

interface PlayerCardProps {
  player: Profile;
  aggregates?: PlayerCareerAggregates;
}

export function PlayerCard({ player, aggregates }: PlayerCardProps) {
  const avgRating = aggregates?.avgRating
    ? aggregates.avgRating.toFixed(1)
    : '--';
  const dorsal = player.jersey_number ?? '--';
  const accentColor = player.is_captain ? '#d4bf92' : '#4f8bff';

  return (
    <Link
      href={`/players/${player.id}`}
      className="editorial-card editorial-card-hover group flex flex-col overflow-hidden"
    >
      {/* Editorial Portrait Photo Frame */}
      <div className="relative aspect-[4/4.2] w-full overflow-hidden border-b border-white/[0.07] bg-[#090b10]">
        {player.avatar_url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={player.avatar_url}
            alt={player.gamertag}
            loading="lazy"
            className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
          />
        ) : (
          <svg
            viewBox="0 0 180 200"
            className="h-full w-full transition duration-500 group-hover:scale-105"
            aria-hidden="true"
          >
            <defs>
              <linearGradient
                id={`card-bg-${player.id}`}
                x1="0"
                y1="0"
                x2="0"
                y2="1"
              >
                <stop offset="0%" stopColor="#141923" />
                <stop offset="100%" stopColor="#07080b" />
              </linearGradient>
              <radialGradient
                id={`card-glow-${player.id}`}
                cx="50%"
                cy="35%"
                r="55%"
              >
                <stop offset="0%" stopColor={accentColor} stopOpacity="0.2" />
                <stop offset="100%" stopColor={accentColor} stopOpacity="0" />
              </radialGradient>
            </defs>
            <rect
              width="180"
              height="200"
              fill={`url(#card-bg-${player.id})`}
            />
            <rect
              width="180"
              height="200"
              fill={`url(#card-glow-${player.id})`}
            />
            <text
              x="152"
              y="64"
              textAnchor="end"
              fill="rgba(255,255,255,0.06)"
              fontFamily="monospace"
              fontSize="60"
              fontWeight="700"
            >
              {dorsal}
            </text>
            <circle
              cx="90"
              cy="78"
              r="26"
              fill="#1d2330"
              stroke="rgba(255,255,255,0.16)"
              strokeWidth="1.2"
            />
            <path
              d="M36 200 C36 146 58 122 90 122 C122 122 144 146 144 200 Z"
              fill="#161b24"
              stroke="rgba(255,255,255,0.14)"
              strokeWidth="1.2"
            />
            <path
              d="M68 126 L90 144 L112 126"
              fill="none"
              stroke={accentColor}
              strokeOpacity="0.6"
              strokeWidth="1.4"
            />
          </svg>
        )}

        {/* Top Badges: Rating / Position & Dorsal / Captain */}
        <div className="absolute inset-x-3 top-3 flex items-start justify-between sm:inset-x-3.5 sm:top-3.5">
          <div className="rounded-xl border border-white/15 bg-[#07080b]/85 px-2.5 py-1.5">
            <div className="font-tabular text-base font-semibold leading-none text-white sm:text-lg">
              {avgRating}
            </div>
            <div className="mt-0.5 text-[11px] font-medium text-[#4f8bff]">
              {player.primary_position}
            </div>
          </div>

          <div className="flex flex-col items-end gap-1.5">
            <span className="font-tabular rounded-full border border-white/15 bg-[#07080b]/85 px-2.5 py-0.5 text-xs text-zinc-200">
              #{dorsal}
            </span>
            {player.is_captain && (
              <span className="inline-flex items-center gap-1 rounded-full border border-[#d4bf92]/45 bg-[#1b1710]/90 px-2.5 py-0.5 text-[11px] font-medium text-[#d4bf92]">
                <Crown className="h-3 w-3" />
                Capitán
              </span>
            )}
          </div>
        </div>

        {/* Bottom Nameplate */}
        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#07080b] via-[#07080b]/85 to-transparent px-4 pb-3.5 pt-12">
          <h3 className="truncate text-base font-semibold text-white transition group-hover:text-[#4f8bff]">
            {player.gamertag}
          </h3>
          <p className="mt-0.5 truncate text-xs text-zinc-400">
            {player.full_name || 'Jugador Oficial'}
            {player.nationality ? ` · ${player.nationality}` : ''}
          </p>
        </div>
      </div>

      {/* Telemetry Strip + Enter Profile CTA */}
      <div className="space-y-3 bg-[#0c0e13]/95 p-4">
        <div className="font-tabular grid grid-cols-3 text-center text-xs">
          <div>
            <div className="font-semibold text-white">
              {aggregates?.matchesPlayed ?? 0}
            </div>
            <div className="text-[10px] uppercase tracking-wider text-zinc-500">
              PJ
            </div>
          </div>
          <div>
            <div className="font-semibold text-white">
              {aggregates?.totalGoals ?? 0}
            </div>
            <div className="text-[10px] uppercase tracking-wider text-zinc-500">
              GOL
            </div>
          </div>
          <div>
            <div className="font-semibold text-white">
              {aggregates?.totalAssists ?? 0}
            </div>
            <div className="text-[10px] uppercase tracking-wider text-zinc-500">
              ASI
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between border-t border-white/[0.07] pt-3 text-xs">
          <span className="truncate text-zinc-500">
            {player.preferred_foot
              ? `Pie ${player.preferred_foot.toLowerCase()}`
              : 'Ficha oficial'}
          </span>
          <span className="inline-flex shrink-0 items-center gap-1 font-medium text-white transition group-hover:text-[#4f8bff]">
            Ver perfil
            <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
          </span>
        </div>
      </div>
    </Link>
  );
}
