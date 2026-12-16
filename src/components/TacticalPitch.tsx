'use client';

import { Crown, Shield } from 'lucide-react';
import { getFormationSlots } from '@/lib/formations';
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

  const slots = getFormationSlots(formation);
  const usedIds = new Set<string>();

  const mappedSlots = slots.map((slot) => {
    const byCoords = starters.find(
      (s) =>
        !usedIds.has(s.id) &&
        Math.abs(Number(s.pitch_x) - slot.x) < 2 &&
        Math.abs(Number(s.pitch_y) - slot.y) < 2
    );
    const byPos =
      byCoords ||
      starters.find(
        (s) => !usedIds.has(s.id) && s.pitch_position === slot.label
      );
    if (byPos) usedIds.add(byPos.id);
    return { slot, playerStat: byPos ?? null };
  });

  const extraStarters = starters.filter((s) => !usedIds.has(s.id));

  const renderAssignedNode = (
    item: MatchPlayerStat,
    x: number,
    y: number,
    posLabel: string
  ) => {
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
          left: `${x}%`,
          top: `${y}%`,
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
              <span className="font-tabular">{dorsal ?? posLabel}</span>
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
              {posLabel}
            </p>
          </div>
        </div>
      </button>
    );
  };

  const pendingSlotsCount = mappedSlots.filter((m) => !m.playerStat).length;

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
          <div className="flex items-center gap-2">
            {pendingSlotsCount > 0 && (
              <span className="rounded-full border border-white/10 bg-white/[0.03] px-2.5 py-0.5 text-[10px] text-zinc-400">
                {starters.length === 0
                  ? 'Pendiente de confirmar'
                  : `${pendingSlotsCount} por confirmar`}
              </span>
            )}
            <span className="font-tabular text-xs font-semibold text-white">
              {formation}
            </span>
          </div>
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

          {mappedSlots.map(({ slot, playerStat }) => {
            if (playerStat) {
              return renderAssignedNode(
                playerStat,
                slot.x,
                slot.y,
                playerStat.pitch_position || slot.label
              );
            }

            return (
              <div
                key={slot.slotId}
                title={`${slot.label} · Pendiente de confirmar`}
                style={{
                  left: `${slot.x}%`,
                  top: `${slot.y}%`,
                }}
                className="absolute -translate-x-1/2 -translate-y-1/2 select-none"
              >
                <div className="flex flex-col items-center">
                  <div className="flex h-9 w-9 items-center justify-center rounded-full border border-dashed border-white/25 bg-[#0d1016]/85 text-[10px] font-medium text-zinc-400 sm:h-11 sm:w-11">
                    {slot.label}
                  </div>
                  <div className="mt-1 rounded bg-[#07080b]/85 px-1.5 py-0.5 text-center">
                    <p className="max-w-[74px] truncate text-[9px] text-zinc-500">
                      Pendiente
                    </p>
                  </div>
                </div>
              </div>
            );
          })}

          {extraStarters.map((item) =>
            renderAssignedNode(
              item,
              Number(item.pitch_x),
              Number(item.pitch_y),
              item.pitch_position
            )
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
