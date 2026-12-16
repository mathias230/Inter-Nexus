'use client';

import { useState } from 'react';
import { Check, Crown, Shield, Trash2, X } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { translateJerseyDbError } from '@/lib/jerseys';
import { POSITIONS } from '@/lib/formations';
import type { Profile } from '@/types/database';

interface PlayersAdminPanelProps {
  players: Profile[];
  setPlayers: React.Dispatch<React.SetStateAction<Profile[]>>;
  onNotify: (msg: string) => void;
}

export function PlayersAdminPanel({
  players,
  setPlayers,
  onNotify,
}: PlayersAdminPanelProps) {
  const [busyId, setBusyId] = useState<string | null>(null);

  const updatePlayer = async (id: string, patch: Partial<Profile>) => {
    setBusyId(id);
    if (typeof patch.jersey_number === 'number') {
      const takenBy = players.find(
        (other) =>
          other.id !== id &&
          other.status !== 'rejected' &&
          other.jersey_number === patch.jersey_number
      );
      if (takenBy) {
        setBusyId(null);
        onNotify(
          `Error: El dorsal #${patch.jersey_number} ya está ocupado por ${takenBy.gamertag}.`
        );
        return false;
      }
    }

    const supabase = createClient();
    const { data, error } = await supabase
      .from('profiles')
      .update(patch)
      .eq('id', id)
      .select('*')
      .single();

    setBusyId(null);
    if (error) {
      onNotify(`Error: ${translateJerseyDbError(error.message)}`);
      return false;
    }

    setPlayers((prev) => prev.map((p) => (p.id === id ? (data as Profile) : p)));
    onNotify('Jugador actualizado.');
    return true;
  };

  const deletePlayer = async (id: string) => {
    setBusyId(id);
    const supabase = createClient();
    const { error } = await supabase.from('profiles').delete().eq('id', id);
    setBusyId(null);
    if (error) {
      onNotify(`Error: ${error.message}`);
      return;
    }
    setPlayers((prev) => prev.filter((p) => p.id !== id));
    onNotify('Perfil eliminado.');
  };

  const pending = players.filter((p) => p.status === 'pending');
  const others = players.filter((p) => p.status !== 'pending');

  return (
    <div className="space-y-6">
      {pending.length > 0 && (
        <div className="editorial-card space-y-3 p-5">
          <h3 className="text-sm font-medium uppercase tracking-wider text-[#d4bf92]">
            Solicitudes Pendientes de Aprobación ({pending.length})
          </h3>
          <div className="space-y-2.5">
            {pending.map((p) => (
              <div
                key={p.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#d4bf92]/25 bg-[#07080b] p-3.5"
              >
                <div>
                  <p className="font-medium text-white">
                    {p.gamertag}{' '}
                    <span className="text-xs font-normal text-zinc-400">
                      ({p.email})
                    </span>
                  </p>
                  <p className="text-xs text-zinc-500">
                    Posición: {p.primary_position} · Dorsal #
                    {p.jersey_number ?? '-'}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={busyId === p.id}
                    onClick={() => updatePlayer(p.id, { status: 'approved' })}
                    className="inline-flex items-center gap-1 rounded-full border border-emerald-400/40 bg-emerald-500/15 px-3.5 py-1.5 text-xs font-medium text-emerald-300 transition hover:bg-emerald-500/25"
                  >
                    <Check className="h-3.5 w-3.5" /> Aprobar
                  </button>
                  <button
                    type="button"
                    disabled={busyId === p.id}
                    onClick={() => updatePlayer(p.id, { status: 'rejected' })}
                    className="inline-flex items-center gap-1 rounded-full border border-rose-400/40 bg-rose-500/15 px-3.5 py-1.5 text-xs font-medium text-rose-300 transition hover:bg-rose-500/25"
                  >
                    <X className="h-3.5 w-3.5" /> Rechazar
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="editorial-card space-y-4 p-5">
        <h3 className="text-base font-medium text-white">
          Plantilla y Permisos ({others.length})
        </h3>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-left text-xs">
            <thead>
              <tr className="border-b border-white/[0.07] text-[11px] uppercase tracking-wider text-zinc-400">
                <th className="py-2.5 pr-3 font-medium">Jugador</th>
                <th className="px-2 py-2.5 font-medium">Estado</th>
                <th className="px-2 py-2.5 font-medium">Posición</th>
                <th className="px-2 py-2.5 font-medium">Dorsal</th>
                <th className="px-2 py-2.5 font-medium">Rol</th>
                <th className="px-2 py-2.5 text-center font-medium">Capitán</th>
                <th className="py-2.5 pl-2 text-right font-medium">Eliminar</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06]">
              {others.map((p) => (
                <tr key={p.id} className="hover:bg-white/[0.02]">
                  <td className="py-3 pr-3">
                    <p className="font-medium text-white">{p.gamertag}</p>
                    <p className="text-[11px] text-zinc-500">{p.email}</p>
                  </td>
                  <td className="px-2 py-3">
                    <select
                      value={p.status}
                      disabled={busyId === p.id}
                      onChange={(e) =>
                        updatePlayer(p.id, {
                          status: e.target.value as Profile['status'],
                        })
                      }
                      className="luxury-input px-2.5 py-1.5 text-xs"
                    >
                      <option value="approved">Aprobado</option>
                      <option value="pending">Pendiente</option>
                      <option value="rejected">Rechazado</option>
                    </select>
                  </td>
                  <td className="px-2 py-3">
                    <select
                      value={p.primary_position}
                      disabled={busyId === p.id}
                      onChange={(e) =>
                        updatePlayer(p.id, { primary_position: e.target.value })
                      }
                      className="luxury-input px-2.5 py-1.5 text-xs"
                    >
                      {POSITIONS.map((pos) => (
                        <option key={pos} value={pos}>
                          {pos}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="px-2 py-3">
                    <input
                      key={`${p.id}-${p.jersey_number ?? 'none'}`}
                      type="number"
                      min={1}
                      max={99}
                      defaultValue={p.jersey_number ?? ''}
                      onBlur={async (e) => {
                        const raw = e.target.value.trim();
                        if (!raw) return;
                        const val = Number(raw);
                        if (val >= 1 && val <= 99 && val !== p.jersey_number) {
                          const ok = await updatePlayer(p.id, { jersey_number: val });
                          if (!ok) {
                            e.target.value =
                              p.jersey_number !== null ? String(p.jersey_number) : '';
                          }
                        } else if (val < 1 || val > 99) {
                          e.target.value =
                            p.jersey_number !== null ? String(p.jersey_number) : '';
                        }
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.currentTarget.blur();
                        }
                      }}
                      className="luxury-input font-tabular w-16 px-2.5 py-1.5 text-xs"
                    />
                  </td>
                  <td className="px-2 py-3">
                    <select
                      value={p.role}
                      disabled={busyId === p.id}
                      onChange={(e) =>
                        updatePlayer(p.id, {
                          role: e.target.value as Profile['role'],
                        })
                      }
                      className="luxury-input px-2.5 py-1.5 text-xs"
                    >
                      <option value="player">Jugador</option>
                      <option value="admin">Admin</option>
                    </select>
                  </td>
                  <td className="px-2 py-3 text-center">
                    <button
                      type="button"
                      disabled={busyId === p.id}
                      onClick={() =>
                        updatePlayer(p.id, { is_captain: !p.is_captain })
                      }
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-medium transition ${
                        p.is_captain
                          ? 'border border-[#d4bf92]/45 bg-[#d4bf92]/15 text-[#d4bf92]'
                          : 'border border-white/10 bg-[#07080b] text-zinc-500'
                      }`}
                    >
                      <Crown className="h-3 w-3" />
                      {p.is_captain ? 'Sí' : 'No'}
                    </button>
                  </td>
                  <td className="py-3 pl-2 text-right">
                    <button
                      type="button"
                      disabled={busyId === p.id}
                      onClick={() => deletePlayer(p.id)}
                      className="rounded-lg p-1.5 text-zinc-500 transition hover:bg-rose-500/15 hover:text-rose-300"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="flex items-center gap-1.5 text-xs text-zinc-500">
          <Shield className="h-3.5 w-3.5 text-[#4f8bff]" />
          Solo los jugadores con estado &ldquo;Aprobado&rdquo; pueden subir sus estadísticas cuando los pongas en una alineación.
        </p>
      </div>
    </div>
  );
}
