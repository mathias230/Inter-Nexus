'use client';

import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Check,
  Crown,
  Eye,
  EyeOff,
  FileText,
  Plus,
  Shield,
  Trash2,
  X,
} from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { translateJerseyDbError } from '@/lib/jerseys';
import { notifyDiscord } from '@/lib/discord';
import { POSITIONS } from '@/lib/formations';
import type {
  DisciplinaryStatus,
  NoteVisibility,
  PlayerNote,
  PlayerNoteType,
  Profile,
} from '@/types/database';

interface PlayersAdminPanelProps {
  players: Profile[];
  setPlayers: React.Dispatch<React.SetStateAction<Profile[]>>;
  notes: PlayerNote[];
  setNotes: React.Dispatch<React.SetStateAction<PlayerNote[]>>;
  lastMatchByPlayer: Record<string, string>;
  currentAdminId: string;
  onNotify: (msg: string) => void;
}

const NOTE_TYPE_META: Record<
  PlayerNoteType,
  { label: string; badgeClass: string; countsAsStrike: boolean }
> = {
  note: {
    label: 'Nota interna',
    badgeClass: 'border-white/15 bg-white/[0.04] text-zinc-300',
    countsAsStrike: false,
  },
  warning: {
    label: 'Advertencia / Strike',
    badgeClass: 'border-amber-400/40 bg-amber-500/15 text-amber-300',
    countsAsStrike: true,
  },
  absence: {
    label: 'Ausencia a partido',
    badgeClass: 'border-rose-400/40 bg-rose-500/15 text-rose-300',
    countsAsStrike: true,
  },
  inactivity: {
    label: 'Inactividad',
    badgeClass: 'border-orange-400/40 bg-orange-500/15 text-orange-300',
    countsAsStrike: true,
  },
  praise: {
    label: 'Reconocimiento',
    badgeClass: 'border-emerald-400/40 bg-emerald-500/15 text-emerald-300',
    countsAsStrike: false,
  },
};

function getInactivityInfo(
  playerId: string,
  lastMatchByPlayer: Record<string, string>
): { label: string; toneClass: string } {
  const lastIso = lastMatchByPlayer[playerId];
  if (!lastIso) {
    return {
      label: 'Sin partidos',
      toneClass: 'border-white/10 bg-[#07080b] text-zinc-500',
    };
  }
  const diffDays = Math.max(
    0,
    Math.floor((Date.now() - new Date(lastIso).getTime()) / 86_400_000)
  );
  if (diffDays <= 6) {
    return {
      label: diffDays === 0 ? 'Hoy' : `Hace ${diffDays}d`,
      toneClass: 'border-emerald-400/30 bg-emerald-500/10 text-emerald-300',
    };
  }
  if (diffDays <= 14) {
    return {
      label: `${diffDays}d sin jugar`,
      toneClass: 'border-amber-400/35 bg-amber-500/10 text-amber-300',
    };
  }
  return {
    label: `${diffDays}d inactivo`,
    toneClass: 'border-rose-400/40 bg-rose-500/15 text-rose-300',
  };
}

export function PlayersAdminPanel({
  players,
  setPlayers,
  notes,
  setNotes,
  lastMatchByPlayer,
  currentAdminId,
  onNotify,
}: PlayersAdminPanelProps) {
  const [busyId, setBusyId] = useState<string | null>(null);
  const [notesPlayerId, setNotesPlayerId] = useState<string | null>(null);
  const [noteForm, setNoteForm] = useState<{
    note_type: PlayerNoteType;
    content: string;
    visibility: NoteVisibility;
  }>({
    note_type: 'warning',
    content: '',
    visibility: 'private',
  });
  const [savingNote, setSavingNote] = useState(false);

  const notesByPlayer = useMemo(() => {
    const map: Record<string, PlayerNote[]> = {};
    for (const n of notes) {
      if (!map[n.player_id]) map[n.player_id] = [];
      map[n.player_id].push(n);
    }
    return map;
  }, [notes]);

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

  const activePlayerForNotes = players.find((p) => p.id === notesPlayerId) ?? null;
  const activePlayerNotes = notesPlayerId ? notesByPlayer[notesPlayerId] ?? [] : [];

  const handleAddNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activePlayerForNotes || !noteForm.content.trim()) return;
    setSavingNote(true);
    const supabase = createClient();

    const { data, error } = await supabase
      .from('player_notes')
      .insert({
        player_id: activePlayerForNotes.id,
        author_id: currentAdminId,
        note_type: noteForm.note_type,
        content: noteForm.content.trim(),
        visibility: noteForm.visibility,
        is_active: true,
      })
      .select('*, author:profiles!player_notes_author_id_fkey(id, gamertag)')
      .single();

    setSavingNote(false);
    if (error) {
      onNotify(`Error: ${error.message}`);
      return;
    }

    const created = data as PlayerNote;
    setNotes((prev) => [created, ...prev]);
    setNoteForm((prev) => ({ ...prev, content: '' }));

    const meta = NOTE_TYPE_META[created.note_type];
    const activeStrikes = [...activePlayerNotes, created].filter(
      (n) => n.is_active && NOTE_TYPE_META[n.note_type].countsAsStrike
    ).length;

    if (meta.countsAsStrike) {
      void notifyDiscord({
        type: 'staff_note',
        staffPayload: {
          playerGamertag: activePlayerForNotes.gamertag,
          noteTypeLabel: meta.label,
          content: created.content,
          visibility: created.visibility,
          activeStrikes,
        },
      });
    }

    onNotify(
      created.visibility === 'public'
        ? 'Nota pública guardada (visible para el jugador).'
        : 'Nota privada guardada (solo Admins).'
    );
  };

  const toggleNoteVisibility = async (note: PlayerNote) => {
    const nextVis: NoteVisibility =
      note.visibility === 'public' ? 'private' : 'public';
    const supabase = createClient();
    const { data, error } = await supabase
      .from('player_notes')
      .update({ visibility: nextVis })
      .eq('id', note.id)
      .select('*, author:profiles!player_notes_author_id_fkey(id, gamertag)')
      .single();

    if (error) {
      onNotify(`Error: ${error.message}`);
      return;
    }
    setNotes((prev) =>
      prev.map((n) => (n.id === note.id ? (data as PlayerNote) : n))
    );
    onNotify(
      nextVis === 'public'
        ? 'Nota cambiada a Pública.'
        : 'Nota cambiada a Privada.'
    );
  };

  const toggleNoteActive = async (note: PlayerNote) => {
    const supabase = createClient();
    const { data, error } = await supabase
      .from('player_notes')
      .update({ is_active: !note.is_active })
      .eq('id', note.id)
      .select('*, author:profiles!player_notes_author_id_fkey(id, gamertag)')
      .single();

    if (error) {
      onNotify(`Error: ${error.message}`);
      return;
    }
    setNotes((prev) =>
      prev.map((n) => (n.id === note.id ? (data as PlayerNote) : n))
    );
  };

  const deleteNote = async (noteId: string) => {
    const supabase = createClient();
    const { error } = await supabase.from('player_notes').delete().eq('id', noteId);
    if (error) {
      onNotify(`Error: ${error.message}`);
      return;
    }
    setNotes((prev) => prev.filter((n) => n.id !== noteId));
    onNotify('Nota eliminada.');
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
          Plantilla, Permisos &amp; Disciplina ({others.length})
        </h3>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[1040px] text-left text-xs">
            <thead>
              <tr className="border-b border-white/[0.07] text-[11px] uppercase tracking-wider text-zinc-400">
                <th className="py-2.5 pr-3 font-medium">Jugador</th>
                <th className="px-2 py-2.5 font-medium">Estado</th>
                <th className="px-2 py-2.5 font-medium">Posición</th>
                <th className="px-2 py-2.5 font-medium">Dorsal</th>
                <th className="px-2 py-2.5 font-medium">Actividad</th>
                <th className="px-2 py-2.5 font-medium">Disciplina (Púb / Priv)</th>
                <th className="px-2 py-2.5 font-medium">Notas / Strikes</th>
                <th className="px-2 py-2.5 font-medium">Rol</th>
                <th className="px-2 py-2.5 text-center font-medium">Capitán</th>
                <th className="py-2.5 pl-2 text-right font-medium">Eliminar</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06]">
              {others.map((p) => {
                const pNotes = notesByPlayer[p.id] ?? [];
                const activeStrikes = pNotes.filter(
                  (n) => n.is_active && NOTE_TYPE_META[n.note_type].countsAsStrike
                ).length;
                const inactivity = getInactivityInfo(p.id, lastMatchByPlayer);
                const discStatus = p.disciplinary_status ?? 'ok';
                const discVis = p.disciplinary_visibility ?? 'private';

                return (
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
                            const ok = await updatePlayer(p.id, {
                              jersey_number: val,
                            });
                            if (!ok) {
                              e.target.value =
                                p.jersey_number !== null
                                  ? String(p.jersey_number)
                                  : '';
                            }
                          } else if (val < 1 || val > 99) {
                            e.target.value =
                              p.jersey_number !== null
                                ? String(p.jersey_number)
                                : '';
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
                      <span
                        className={`inline-flex rounded-full border px-2.5 py-1 text-[11px] font-medium ${inactivity.toneClass}`}
                      >
                        {inactivity.label}
                      </span>
                    </td>
                    <td className="px-2 py-3">
                      <div className="flex items-center gap-1.5">
                        <select
                          value={discStatus}
                          disabled={busyId === p.id}
                          onChange={(e) =>
                            updatePlayer(p.id, {
                              disciplinary_status: e.target
                                .value as DisciplinaryStatus,
                            })
                          }
                          className="luxury-input px-2 py-1.5 text-xs"
                        >
                          <option value="ok">Al día</option>
                          <option value="watch">Observación</option>
                          <option value="sanctioned">Sancionado</option>
                        </select>
                        <button
                          type="button"
                          disabled={busyId === p.id}
                          onClick={() =>
                            updatePlayer(p.id, {
                              disciplinary_visibility:
                                discVis === 'public' ? 'private' : 'public',
                            })
                          }
                          title={
                            discVis === 'public'
                              ? 'Estado visible para el jugador (clic para hacerlo privado)'
                              : 'Estado privado solo para Admins (clic para hacerlo público)'
                          }
                          className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1.5 text-[10px] font-medium transition ${
                            discVis === 'public'
                              ? 'border-[#4f8bff]/40 bg-[#4f8bff]/15 text-[#9cc0ff]'
                              : 'border-white/10 bg-[#07080b] text-zinc-400'
                          }`}
                        >
                          {discVis === 'public' ? (
                            <Eye className="h-3 w-3" />
                          ) : (
                            <EyeOff className="h-3 w-3" />
                          )}
                          {discVis === 'public' ? 'Púb' : 'Priv'}
                        </button>
                      </div>
                    </td>
                    <td className="px-2 py-3">
                      <button
                        type="button"
                        onClick={() => setNotesPlayerId(p.id)}
                        className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11px] font-medium transition ${
                          activeStrikes > 0
                            ? 'border-amber-400/40 bg-amber-500/15 text-amber-300 hover:bg-amber-500/25'
                            : 'border-white/15 bg-[#07080b] text-zinc-300 hover:border-white/35'
                        }`}
                      >
                        {activeStrikes > 0 ? (
                          <AlertTriangle className="h-3 w-3" />
                        ) : (
                          <FileText className="h-3 w-3 text-[#4f8bff]" />
                        )}
                        <span className="font-tabular">{activeStrikes}/3</span>
                        <span className="text-zinc-500">({pNotes.length})</span>
                      </button>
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
                );
              })}
            </tbody>
          </table>
        </div>
        <p className="flex items-center gap-1.5 text-xs text-zinc-500">
          <Shield className="h-3.5 w-3.5 text-[#4f8bff]" />
          Solo los jugadores con estado &ldquo;Aprobado&rdquo; pueden subir sus estadísticas. Cada nota y estado disciplinario puede marcarse como Público o Privado.
        </p>
      </div>

      {/* MODAL DE NOTAS & STRIKES */}
      {activePlayerForNotes && (
        <div
          onClick={() => setNotesPlayerId(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3 backdrop-blur-sm sm:p-5"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="editorial-card max-h-[90dvh] w-full max-w-2xl space-y-5 overflow-y-auto p-5 sm:p-6"
          >
            <div className="flex items-center justify-between border-b border-white/[0.08] pb-3">
              <div>
                <p className="text-[11px] uppercase tracking-[0.2em] text-[#d4bf92]">
                  Bitácora del Jugador
                </p>
                <h4 className="text-lg font-medium text-white">
                  {activePlayerForNotes.gamertag} · #{activePlayerForNotes.jersey_number ?? '--'}
                </h4>
              </div>
              <button
                type="button"
                onClick={() => setNotesPlayerId(null)}
                className="rounded-lg p-1.5 text-zinc-400 hover:bg-white/5 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form
              onSubmit={handleAddNote}
              className="space-y-3 rounded-xl border border-white/[0.08] bg-[#07080b] p-4"
            >
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="flex flex-col gap-1">
                  <span className="text-[11px] text-zinc-400">Tipo</span>
                  <select
                    value={noteForm.note_type}
                    onChange={(e) =>
                      setNoteForm({
                        ...noteForm,
                        note_type: e.target.value as PlayerNoteType,
                      })
                    }
                    className="luxury-input px-3 py-2 text-xs"
                  >
                    <option value="warning">Advertencia / Strike</option>
                    <option value="absence">Ausencia a partido</option>
                    <option value="inactivity">Inactividad</option>
                    <option value="note">Nota interna</option>
                    <option value="praise">Reconocimiento</option>
                  </select>
                </label>

                <label className="flex flex-col gap-1">
                  <span className="text-[11px] text-zinc-400">Visibilidad</span>
                  <select
                    value={noteForm.visibility}
                    onChange={(e) =>
                      setNoteForm({
                        ...noteForm,
                        visibility: e.target.value as NoteVisibility,
                      })
                    }
                    className="luxury-input px-3 py-2 text-xs"
                  >
                    <option value="private">Privado (Solo Admins)</option>
                    <option value="public">Público (Visible al jugador)</option>
                  </select>
                </label>
              </div>

              <textarea
                rows={2}
                required
                placeholder="Ej. Faltó sin avisar al partido contra..."
                value={noteForm.content}
                onChange={(e) =>
                  setNoteForm({ ...noteForm, content: e.target.value })
                }
                className="luxury-input w-full px-3 py-2 text-xs"
              />

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={savingNote}
                  className="pill-primary px-4 py-2 text-xs disabled:opacity-50"
                >
                  <Plus className="h-3.5 w-3.5" />
                  {savingNote ? 'Guardando...' : 'Añadir Registro'}
                </button>
              </div>
            </form>

            <div className="space-y-2.5">
              {activePlayerNotes.length === 0 ? (
                <p className="py-6 text-center text-xs text-zinc-500">
                  Este jugador no tiene notas ni advertencias registradas.
                </p>
              ) : (
                activePlayerNotes.map((n) => {
                  const meta = NOTE_TYPE_META[n.note_type];
                  return (
                    <div
                      key={n.id}
                      className={`rounded-xl border p-3.5 transition ${
                        n.is_active
                          ? 'border-white/10 bg-[#07080b]'
                          : 'border-white/[0.04] bg-[#07080b]/40 opacity-60'
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={`rounded-full border px-2.5 py-0.5 text-[10px] font-medium ${meta.badgeClass}`}
                          >
                            {meta.label}
                          </span>
                          <button
                            type="button"
                            onClick={() => toggleNoteVisibility(n)}
                            className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-medium ${
                              n.visibility === 'public'
                                ? 'border-[#4f8bff]/40 bg-[#4f8bff]/15 text-[#9cc0ff]'
                                : 'border-white/15 bg-white/[0.04] text-zinc-400'
                            }`}
                          >
                            {n.visibility === 'public' ? (
                              <Eye className="h-2.5 w-2.5" />
                            ) : (
                              <EyeOff className="h-2.5 w-2.5" />
                            )}
                            {n.visibility === 'public' ? 'Público' : 'Privado'}
                          </button>
                        </div>

                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => toggleNoteActive(n)}
                            className="rounded-full border border-white/15 px-2.5 py-0.5 text-[10px] text-zinc-300 hover:border-white/35"
                          >
                            {n.is_active ? 'Marcar resuelto' : 'Reactivar'}
                          </button>
                          <button
                            type="button"
                            onClick={() => deleteNote(n.id)}
                            className="rounded-lg p-1 text-zinc-500 hover:bg-rose-500/15 hover:text-rose-300"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>

                      <p className="mt-2 text-xs leading-relaxed text-zinc-200">
                        {n.content}
                      </p>
                      <p className="mt-1.5 text-[10px] text-zinc-500">
                        {new Date(n.created_at).toLocaleDateString('es-ES', {
                          day: '2-digit',
                          month: 'short',
                          year: 'numeric',
                        })}
                        {n.author?.gamertag ? ` · Por ${n.author.gamertag}` : ''}
                      </p>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
