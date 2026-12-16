'use client';

import { Crown, Shield } from 'lucide-react';
import type { MatchPlayerStat } from '@/types/database';

interface TacticalPitchProps {
  formation: string;
  stats: MatchPlayerStat[];
  selectedPlayerId?: string | null;
  onSelectPlayer?: (playerId: string) => void;
  currentUserId?: string | null;
}

export function TacticalPitch({
  formation,
  stats,
  selectedPlayerId,
  onSelectPlayer,
  currentUserId,
}: TacticalPitchProps) {
  const starters = stats.filter((s) => s.lineup_role === 'starter');
  const subs = stats.filter((s) => s.lineup_role === 'sub');

  return (
    <div className="space-y-4">
      <div className="editorial-card relative overflow-hidden p-4 sm:p-5">
        <div className="mb-4 flex items-center justify-between border-b border-white/[0.07] pb-3">
          <div className="flex items-center gap-2">
            <Shield className="h-4 w-4 text-[#4f8bff]" />
            <span className="text-xs font-medium uppercase tracking-[0.18em] text-zinc-400">
              Pizarra Táctica
            </span>
          </div>
          <span className="font-tabular text-xs font-semibold text-white">
            {formation}
          </span>
        </div>

        <div className="relative mx-auto aspect-[4/5] w-full max-w-[460px] overflow-hidden rounded-xl border border-white/10 bg-[#07080b]">
          <svg
            viewBox="0 0 100 125"
            className="pointer-events-none absolute inset-0 h-full w-full opacity-30"
            preserveAspectRatio="none"
          >
            <rect
              x="4"
              y="4"
              width="92"
              height="117"
              fill="none"
              stroke="rgba(255,255,255,0.3)"
              strokeWidth="0.5"
            />
            <line
              x1="4"
              y1="62.5"
              x2="96"
              y2="62.5"
              stroke="rgba(255,255,255,0.3)"
              strokeWidth="0.5"
            />
            <circle
              cx="50"
              cy="62.5"
              r="13"
              fill="none"
              stroke="rgba(255,255,255,0.3)"
              strokeWidth="0.5"
            />
            <circle cx="50" cy="62.5" r="0.8" fill="rgba(79,139,255,0.85)" />
            <rect
              x="24"
              y="4"
              width="52"
              height="18"
              fill="none"
              stroke="rgba(255,255,255,0.24)"
              strokeWidth="0.5"
            />
            <rect
              x="36"
              y="4"
              width="28"
              height="7"
              fill="none"
              stroke="rgba(255,255,255,0.24)"
              strokeWidth="0.5"
            />
            <rect
              x="24"
              y="103"
              width="52"
              height="18"
              fill="none"
              stroke="rgba(255,255,255,0.24)"
              strokeWidth="0.5"
            />
            <rect
              x="36"
              y="114"
              width="28"
              height="7"
              fill="none"
              stroke="rgba(255,255,255,0.24)"
              strokeWidth="0.5"
            />
          </svg>

          <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
            <span className="select-none text-xl font-light tracking-[0.45em] text-white/[0.04] uppercase sm:text-2xl">
              INTER XI
            </span>
          </div>

          {starters.length === 0 ? (
            <div className="absolute inset-0 flex flex-col items-center justify-center px-6 text-center">
              <p className="text-xs font-medium text-zinc-400">
                Alineación aún no publicada
              </p>
              <p className="mt-1 text-[11px] text-zinc-600">
                El Admin asignará los titulares desde el Panel Admin.
              </p>
            </div>
          ) : (
            starters.map((item) => {
              const isSelected = selectedPlayerId === item.player_id;
              const isMe = currentUserId === item.player_id;
              const name = item.player?.gamertag || 'Jugador';
              const dorsal = item.player?.jersey_number;

              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectPlayer?.(item.player_id)}
                  style={{
                    left: `${item.pitch_x}%`,
                    top: `${item.pitch_y}%`,
                  }}
                  className="group absolute -translate-x-1/2 -translate-y-1/2 focus:outline-none"
                >
                  <div className="relative flex flex-col items-center">
                    {item.is_mvp && (
                      <span className="mb-0.5 inline-flex items-center gap-0.5 rounded-full border border-[#d4bf92]/40 bg-[#07080b]/90 px-1.5 py-0.2 font-mono text-[8px] font-semibold text-[#d4bf92]">
                        <Crown className="h-2.5 w-2.5" />
                        MVP
                      </span>
                    )}

                    <div
                      className={`relative flex h-9 w-9 items-center justify-center rounded-full border text-xs font-semibold transition-transform group-hover:scale-110 sm:h-11 sm:w-11 ${
                        isSelected
                          ? 'scale-110 border-white bg-white text-[#07080b]'
                          : isMe
                          ? 'border-[#4f8bff] bg-[#4f8bff]/20 text-white shadow-[0_0_16px_rgba(79,139,255,0.35)]'
                          : 'border-white/25 bg-[#0d1016] text-zinc-100'
                      }`}
                    >
                      {item.player?.avatar_url ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={item.player.avatar_url}
                          alt={name}
                          className="h-full w-full rounded-full object-cover"
                        />
                      ) : (
                        <span className="font-tabular">
                          {dorsal ?? item.pitch_position}
                        </span>
                      )}

                      {typeof item.rating === 'number' && item.rating > 0 && (
                        <span className="font-tabular absolute -right-2 -top-1.5 rounded-full bg-[#4f8bff] px-1.5 py-0.2 text-[9px] font-semibold text-white">
                          {Number(item.rating).toFixed(1)}
                        </span>
                      )}

                      {(item.goals > 0 || item.assists > 0) && (
                        <span className="font-tabular absolute -bottom-1 -right-2 rounded-full border border-white/20 bg-[#07080b] px-1 text-[8px] font-semibold text-white">
                          {item.goals > 0 ? `${item.goals}G` : ''}
                          {item.assists > 0 ? ` ${item.assists}A` : ''}
                        </span>
                      )}
                    </div>

                    <div className="mt-1 rounded bg-[#07080b]/90 px-1.5 py-0.5 text-center">
                      <p className="max-w-[68px] truncate text-[9px] font-medium text-white sm:max-w-[78px]">
                        {name}
                      </p>
                      <p className="font-tabular text-[8px] uppercase text-zinc-400">
                        {item.pitch_position}
                      </p>
                    </div>
                  </div>
                </button>
              );
            })
          )}
        </div>
      </div>

      {subs.length > 0 && (
        <div className="editorial-card p-4">
          <p className="mb-2.5 text-[11px] uppercase tracking-[0.18em] text-zinc-500">
            Suplentes ({subs.length})
          </p>
          <div className="flex flex-wrap gap-2">
            {subs.map((sub) => {
              const isSelected = selectedPlayerId === sub.player_id;
              return (
                <button
                  key={sub.id}
                  type="button"
                  onClick={() => onSelectPlayer?.(sub.player_id)}
                  className={`flex items-center gap-2 rounded-full border px-3 py-1 font-mono text-xs transition ${
                    isSelected
                      ? 'border-white bg-white text-[#07080b]'
                      : 'border-white/15 bg-[#07080b] text-zinc-300 hover:border-white/40'
                  }`}
                >
                  <span className="text-[10px] text-[#4f8bff]">
                    {sub.pitch_position}
                  </span>
                  <span>{sub.player?.gamertag || 'Suplente'}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
