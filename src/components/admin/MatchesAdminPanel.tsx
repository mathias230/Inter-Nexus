'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  ExternalLink,
  Lock,
  Plus,
  Save,
  Send,
  Trash2,
  Unlock,
  UserPlus,
  Users,
} from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { notifyDiscord } from '@/lib/discord';
import { FORMATIONS, getFormationSlots } from '@/lib/formations';
import type {
  League,
  Match,
  MatchPlayerStat,
  MatchStatus,
  NoteVisibility,
  PlayerNote,
  Profile,
} from '@/types/database';
import { CloudinaryUploader } from '@/components/CloudinaryUploader';

interface MatchesAdminPanelProps {
  matches: Match[];
  setMatches: React.Dispatch<React.SetStateAction<Match[]>>;
  leagues: League[];
  approvedPlayers: Profile[];
  currentAdminId: string;
  onNoteCreated: (note: PlayerNote) => void;
  onNotify: (msg: string) => void;
}

function toLocalInputValue(iso: string) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const offset = d.getTimezoneOffset();
  const local = new Date(d.getTime() - offset * 60_000);
  return local.toISOString().slice(0, 16);
}

interface EditMatchForm extends Partial<Match> {
  scheduled_local?: string;
}

function buildEditMatchState(m: Match | null | undefined): EditMatchForm {
  if (!m) return {};
  return {
    opponent_name: m.opponent_name,
    opponent_short: m.opponent_short ?? '',
    opponent_logo_url: m.opponent_logo_url ?? '',
    opponent_logo_public_id: m.opponent_logo_public_id ?? '',
    league_id: m.league_id ?? '',
    is_home: m.is_home,
    venue: m.venue ?? '',
    status: m.status,
    is_locked: m.is_locked,
    interxi_score: m.interxi_score,
    opponent_score: m.opponent_score,
    formation: m.formation,
    scheduled_at: m.scheduled_at,
    scheduled_local: toLocalInputValue(m.scheduled_at),
    possession: m.possession ?? 50,
    opponent_possession: m.opponent_possession ?? 50,
    team_shots: m.team_shots ?? 0,
    opponent_shots: m.opponent_shots ?? 0,
    team_shots_on_target: m.team_shots_on_target ?? 0,
    opponent_shots_on_target: m.opponent_shots_on_target ?? 0,
    team_pass_accuracy: m.team_pass_accuracy ?? 85,
    opponent_pass_accuracy: m.opponent_pass_accuracy ?? 80,
    team_tackles: m.team_tackles ?? 0,
    opponent_tackles: m.opponent_tackles ?? 0,
    team_xg: m.team_xg ?? 0,
    opponent_xg: m.opponent_xg ?? 0,
    highlights_video_url: m.highlights_video_url ?? '',
    highlights_public_id: m.highlights_public_id ?? '',
    summary: m.summary ?? '',
  };
}

export function MatchesAdminPanel({
  matches,
  setMatches,
  leagues,
  approvedPlayers,
  currentAdminId,
  onNoteCreated,
  onNotify,
}: MatchesAdminPanelProps) {
  const [selectedMatchId, setSelectedMatchId] = useState<string>(
    matches[0]?.id ?? ''
  );
  const [lineup, setLineup] = useState<MatchPlayerStat[]>([]);
  const [loadedMatchId, setLoadedMatchId] = useState<string>('');

  const [newMatch, setNewMatch] = useState(() => ({
    opponent_name: '',
    opponent_short: '',
    opponent_logo_url: '',
    opponent_logo_public_id: '',
    league_id: leagues[0]?.id ?? '',
    is_home: true,
    scheduled_local: toLocalInputValue(
      new Date(Date.now() + 86_400_000).toISOString()
    ),
    formation: '4-3-3',
    venue: 'Estadio Milano Eternal · EA FC Clubs',
  }));
  const [creating, setCreating] = useState(false);
  const [sendingDiscord, setSendingDiscord] = useState(false);

  const selectedMatch = matches.find((m) => m.id === selectedMatchId) ?? null;
  const [editMatch, setEditMatch] = useState<EditMatchForm>(() =>
    buildEditMatchState(matches[0])
  );
  const loadingLineup = Boolean(
    selectedMatch && loadedMatchId !== selectedMatch.id
  );

  const [addPlayerId, setAddPlayerId] = useState<string>(
    approvedPlayers[0]?.id ?? ''
  );
  const [addRole, setAddRole] = useState<'starter' | 'sub'>('starter');
  const [addSlotIndex, setAddSlotIndex] = useState<number>(0);
  const [absenceVisibility, setAbsenceVisibility] =
    useState<NoteVisibility>('private');

  const selectMatch = (match: Match) => {
    setSelectedMatchId(match.id);
    setEditMatch(buildEditMatchState(match));
  };

  useEffect(() => {
    if (!selectedMatch) return;
    let cancelled = false;
    const supabase = createClient();
    supabase
      .from('match_player_stats')
      .select('*, player:profiles(*)')
      .eq('match_id', selectedMatch.id)
      .order('lineup_role', { ascending: true })
      .then(({ data }) => {
        if (cancelled) return;
        setLineup((data as MatchPlayerStat[]) ?? []);
        setLoadedMatchId(selectedMatch.id);
      });
    return () => {
      cancelled = true;
    };
  }, [selectedMatch]);

  const handleCreateMatch = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);
    const supabase = createClient();
    const utcIso = new Date(newMatch.scheduled_local).toISOString();

    const { data, error } = await supabase
      .from('matches')
      .insert({
        opponent_name: newMatch.opponent_name.trim(),
        opponent_short:
          newMatch.opponent_short.trim() ||
          newMatch.opponent_name.trim().slice(0, 3).toUpperCase(),
        opponent_logo_url: newMatch.opponent_logo_url || null,
        opponent_logo_public_id: newMatch.opponent_logo_public_id || null,
        league_id: newMatch.league_id || null,
        is_home: newMatch.is_home,
        scheduled_at: utcIso,
        formation: newMatch.formation,
        venue: newMatch.venue.trim() || null,
        status: 'scheduled',
      })
      .select('*, league:leagues(*)')
      .single();

    setCreating(false);
    if (error) {
      onNotify(`Error: ${error.message}`);
      return;
    }

    const created = data as Match;
    setMatches((prev) => [created, ...prev]);
    selectMatch(created);
    setNewMatch((prev) => ({
      ...prev,
      opponent_name: '',
      opponent_short: '',
      opponent_logo_url: '',
      opponent_logo_public_id: '',
    }));

    const discordRes = await notifyDiscord({
      type: 'match_scheduled',
      matchId: created.id,
    });
    if (discordRes.sent) {
      onNotify('Partido programado y anunciado en Discord.');
    } else if (discordRes.error) {
      onNotify(`Partido programado (aviso Discord pendiente: ${discordRes.error}).`);
    } else {
      onNotify('Partido programado correctamente.');
    }
  };

  const handleSaveMatch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedMatch) return;
    const wasFinished = selectedMatch.status === 'finished';
    const supabase = createClient();

    const scheduledIso = editMatch.scheduled_local
      ? new Date(editMatch.scheduled_local).toISOString()
      : editMatch.scheduled_at;

    const { data, error } = await supabase
      .from('matches')
      .update({
        opponent_name: editMatch.opponent_name?.trim() || selectedMatch.opponent_name,
        opponent_short:
          editMatch.opponent_short?.trim() ||
          editMatch.opponent_name?.trim().slice(0, 3).toUpperCase() ||
          null,
        opponent_logo_url: editMatch.opponent_logo_url || null,
        opponent_logo_public_id: editMatch.opponent_logo_public_id || null,
        league_id: editMatch.league_id || null,
        is_home: Boolean(editMatch.is_home),
        venue: editMatch.venue?.trim() || null,
        status: editMatch.status as MatchStatus,
        is_locked: Boolean(editMatch.is_locked),
        interxi_score: Number(editMatch.interxi_score ?? 0),
        opponent_score: Number(editMatch.opponent_score ?? 0),
        formation: editMatch.formation || '4-3-3',
        scheduled_at: scheduledIso,
        possession: Number(editMatch.possession ?? 50),
        opponent_possession: Number(editMatch.opponent_possession ?? 50),
        team_shots: Number(editMatch.team_shots ?? 0),
        opponent_shots: Number(editMatch.opponent_shots ?? 0),
        team_shots_on_target: Number(editMatch.team_shots_on_target ?? 0),
        opponent_shots_on_target: Number(
          editMatch.opponent_shots_on_target ?? 0
        ),
        team_pass_accuracy: Number(editMatch.team_pass_accuracy ?? 0),
        opponent_pass_accuracy: Number(editMatch.opponent_pass_accuracy ?? 0),
        team_tackles: Number(editMatch.team_tackles ?? 0),
        opponent_tackles: Number(editMatch.opponent_tackles ?? 0),
        team_xg: Number(editMatch.team_xg ?? 0),
        opponent_xg: Number(editMatch.opponent_xg ?? 0),
        highlights_video_url: editMatch.highlights_video_url || null,
        highlights_public_id: editMatch.highlights_public_id || null,
        summary: editMatch.summary || null,
      })
      .eq('id', selectedMatch.id)
      .select('*, league:leagues(*)')
      .single();

    if (error) {
      onNotify(`Error: ${error.message}`);
      return;
    }

    const updated = data as Match;
    setMatches((prev) =>
      prev.map((m) => (m.id === selectedMatch.id ? updated : m))
    );
    setEditMatch(buildEditMatchState(updated));

    if (updated.status === 'finished' && !wasFinished) {
      const discordRes = await notifyDiscord({
        type: 'match_result',
        matchId: updated.id,
      });
      if (discordRes.sent) {
        onNotify('Resultado guardado y publicado en Discord.');
        return;
      }
      if (discordRes.error) {
        onNotify(`Partido actualizado (Discord: ${discordRes.error}).`);
        return;
      }
    }
    onNotify('Partido, marcador y telemetría actualizados.');
  };

  const handlePublishDiscord = async (
    type: 'match_result' | 'match_lineup' | 'match_scheduled'
  ) => {
    if (!selectedMatch) return;
    setSendingDiscord(true);
    const res = await notifyDiscord({
      type,
      matchId: selectedMatch.id,
      manual: true,
    });
    setSendingDiscord(false);
    if (res.sent) {
      onNotify(
        type === 'match_lineup'
          ? 'Alineación publicada en Discord.'
          : type === 'match_result'
          ? 'Resultado, goles, asistencias y MVP publicados en Discord.'
          : 'Anuncio del partido enviado a Discord.'
      );
    } else {
      onNotify(
        `Error: ${res.error || res.reason || 'Configura primero tu Webhook en la pestaña Discord.'}`
      );
    }
  };

  const handleDeleteMatch = async (id: string) => {
    const supabase = createClient();
    const { error } = await supabase.from('matches').delete().eq('id', id);
    if (error) {
      onNotify(`Error: ${error.message}`);
      return;
    }
    const next = matches.filter((m) => m.id !== id);
    setMatches(next);
    if (next[0]) {
      selectMatch(next[0]);
    } else {
      setSelectedMatchId('');
      setEditMatch({});
    }
    onNotify('Partido eliminado.');
  };

  const slots = getFormationSlots(editMatch.formation || '4-3-3');

  const handleAddToLineup = async () => {
    if (!selectedMatch || !addPlayerId) return;
    if (lineup.some((r) => r.player_id === addPlayerId)) {
      onNotify('Ese jugador ya está convocado en este partido.');
      return;
    }
    const slot = slots[addSlotIndex] ?? slots[0];
    const supabase = createClient();

    const { data, error } = await supabase
      .from('match_player_stats')
      .insert({
        match_id: selectedMatch.id,
        player_id: addPlayerId,
        lineup_role: addRole,
        pitch_position: slot.label,
        pitch_x: slot.x,
        pitch_y: slot.y,
      })
      .select('*, player:profiles(*)')
      .single();

    if (error) {
      onNotify(`No se pudo convocar: ${error.message}`);
      return;
    }

    setLineup((prev) => [...prev, data as MatchPlayerStat]);
    onNotify('Jugador añadido a la alineación del partido.');
  };

  const handleRemoveFromLineup = async (rowId: string) => {
    const supabase = createClient();
    const { error } = await supabase
      .from('match_player_stats')
      .delete()
      .eq('id', rowId);

    if (error) {
      onNotify(`Error: ${error.message}`);
      return;
    }
    setLineup((prev) => prev.filter((r) => r.id !== rowId));
    onNotify('Jugador retirado de la convocatoria.');
  };

  const handleMarkAbsence = async (row: MatchPlayerStat) => {
    if (!selectedMatch) return;
    const supabase = createClient();
    const content = `Ausencia en partido vs ${selectedMatch.opponent_name}`;

    const { data, error } = await supabase
      .from('player_notes')
      .insert({
        player_id: row.player_id,
        author_id: currentAdminId,
        match_id: selectedMatch.id,
        note_type: 'absence',
        content,
        visibility: absenceVisibility,
        is_active: true,
      })
      .select('*, author:profiles!player_notes_author_id_fkey(id, gamertag)')
      .single();

    if (error) {
      onNotify(`Error: ${error.message}`);
      return;
    }

    onNoteCreated(data as PlayerNote);
    void notifyDiscord({
      type: 'staff_note',
      staffPayload: {
        playerGamertag: row.player?.gamertag || 'Jugador',
        noteTypeLabel: 'Ausencia a partido',
        content,
        visibility: absenceVisibility,
      },
    });
    onNotify(
      `Ausencia registrada (${
        absenceVisibility === 'public' ? 'Pública' : 'Privada'
      }) para ${row.player?.gamertag || 'el jugador'}.`
    );
  };

  return (
    <div className="space-y-8">
      {/* Create New Match */}
      <form
        onSubmit={handleCreateMatch}
        className="editorial-card space-y-4 p-5"
      >
        <h3 className="flex items-center gap-2 text-sm font-medium uppercase tracking-wider text-[#4f8bff]">
          <Plus className="h-4 w-4" />
          Programar Nuevo Partido
        </h3>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <label className="flex flex-col gap-1.5">
            <span className="text-[11px] text-zinc-400">Rival *</span>
            <input
              type="text"
              required
              value={newMatch.opponent_name}
              onChange={(e) =>
                setNewMatch({ ...newMatch, opponent_name: e.target.value })
              }
              placeholder="Ej. Milano Pro"
              className="luxury-input px-3 py-2 text-xs"
            />
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="text-[11px] text-zinc-400">Liga / Torneo</span>
            <select
              value={newMatch.league_id}
              onChange={(e) =>
                setNewMatch({ ...newMatch, league_id: e.target.value })
              }
              className="luxury-input px-3 py-2 text-xs"
            >
              <option value="">Amistoso Oficial</option>
              {leagues.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.name}
                </option>
              ))}
            </select>
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="text-[11px] text-zinc-400">
              Fecha y Hora (Tu hora → UTC automático)
            </span>
            <input
              type="datetime-local"
              required
              value={newMatch.scheduled_local}
              onChange={(e) =>
                setNewMatch({ ...newMatch, scheduled_local: e.target.value })
              }
              className="luxury-input px-3 py-2 text-xs"
            />
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="text-[11px] text-zinc-400">Formación</span>
            <select
              value={newMatch.formation}
              onChange={(e) =>
                setNewMatch({ ...newMatch, formation: e.target.value })
              }
              className="luxury-input px-3 py-2 text-xs"
            >
              {Object.keys(FORMATIONS).map((f) => (
                <option key={f} value={f}>
                  {f}
                </option>
              ))}
            </select>
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="text-[11px] text-zinc-400">Condición</span>
            <select
              value={newMatch.is_home ? 'home' : 'away'}
              onChange={(e) =>
                setNewMatch({
                  ...newMatch,
                  is_home: e.target.value === 'home',
                })
              }
              className="luxury-input px-3 py-2 text-xs"
            >
              <option value="home">Local (InterXI FC primero)</option>
              <option value="away">Visitante</option>
            </select>
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="text-[11px] text-zinc-400">Estadio / Lobby</span>
            <input
              type="text"
              value={newMatch.venue}
              onChange={(e) =>
                setNewMatch({ ...newMatch, venue: e.target.value })
              }
              className="luxury-input px-3 py-2 text-xs"
            />
          </label>
        </div>

        <CloudinaryUploader
          folder="interxi-fc/opponents"
          accept="image/*"
          label="Escudo del club rival (Opcional)"
          currentUrl={newMatch.opponent_logo_url || null}
          onUploaded={(res) =>
            setNewMatch((prev) => ({
              ...prev,
              opponent_logo_url: res.url,
              opponent_logo_public_id: res.publicId,
            }))
          }
        />

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={creating}
            className="pill-primary px-5 py-2 text-xs"
          >
            {creating ? 'Creando...' : 'Crear Partido'}
          </button>
        </div>
      </form>

      {/* Select Match to Manage */}
      {matches.length > 0 && selectedMatch && (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Left selector */}
          <div className="editorial-card space-y-3 p-4 lg:col-span-4">
            <h4 className="text-xs font-medium uppercase tracking-wider text-zinc-400">
              Selecciona un Partido ({matches.length})
            </h4>
            <div className="max-h-[520px] space-y-2 overflow-y-auto pr-1">
              {matches.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => selectMatch(m)}
                  className={`w-full rounded-xl border p-3 text-left transition ${
                    m.id === selectedMatch.id
                      ? 'border-[#4f8bff]/60 bg-[#4f8bff]/10 text-white'
                      : 'border-white/[0.07] bg-[#07080b] text-zinc-300 hover:border-white/25'
                  }`}
                >
                  <div className="flex items-center justify-between text-xs font-medium">
                    <span className="truncate">vs {m.opponent_name}</span>
                    <span className="font-tabular shrink-0 text-[#4f8bff]">
                      {m.status === 'finished'
                        ? `${m.interxi_score}-${m.opponent_score}`
                        : m.status.toUpperCase()}
                    </span>
                  </div>
                  <p className="mt-1 truncate text-[11px] text-zinc-500">
                    {m.league?.name || 'Amistoso'} · {m.formation}
                  </p>
                </button>
              ))}
            </div>
          </div>

          {/* Right Editor + Lineup */}
          <div className="space-y-6 lg:col-span-8">
            <form
              onSubmit={handleSaveMatch}
              className="editorial-card space-y-5 p-5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.07] pb-3">
                <h4 className="text-lg font-medium text-white">
                  InterXI FC vs {selectedMatch.opponent_name}
                </h4>
                <div className="flex items-center gap-2">
                  <Link
                    href={`/matches/${selectedMatch.id}`}
                    className="pill-outline px-3 py-1 text-[11px]"
                  >
                    <ExternalLink className="h-3 w-3 text-[#4f8bff]" /> Abrir
                    Ficha (Editar Jugadores)
                  </Link>
                  <button
                    type="button"
                    onClick={() => handleDeleteMatch(selectedMatch.id)}
                    className="rounded-full border border-rose-500/35 bg-rose-500/10 p-1.5 text-rose-300 transition hover:bg-rose-500/20"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              {/* Match Core Info */}
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <label className="flex flex-col gap-1">
                  <span className="text-[11px] text-zinc-400">Rival</span>
                  <input
                    type="text"
                    required
                    value={editMatch.opponent_name ?? ''}
                    onChange={(e) =>
                      setEditMatch({
                        ...editMatch,
                        opponent_name: e.target.value,
                      })
                    }
                    className="luxury-input px-2.5 py-2 text-xs"
                  />
                </label>

                <label className="flex flex-col gap-1">
                  <span className="text-[11px] text-zinc-400">Liga</span>
                  <select
                    value={editMatch.league_id ?? ''}
                    onChange={(e) =>
                      setEditMatch({ ...editMatch, league_id: e.target.value })
                    }
                    className="luxury-input px-2.5 py-2 text-xs"
                  >
                    <option value="">Amistoso Oficial</option>
                    {leagues.map((l) => (
                      <option key={l.id} value={l.id}>
                        {l.name}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="flex flex-col gap-1">
                  <span className="text-[11px] text-zinc-400">Fecha y Hora</span>
                  <input
                    type="datetime-local"
                    value={editMatch.scheduled_local ?? ''}
                    onChange={(e) =>
                      setEditMatch({
                        ...editMatch,
                        scheduled_local: e.target.value,
                      })
                    }
                    className="luxury-input px-2.5 py-2 text-xs"
                  />
                </label>

                <label className="flex flex-col gap-1">
                  <span className="text-[11px] text-zinc-400">Estadio</span>
                  <input
                    type="text"
                    value={editMatch.venue ?? ''}
                    onChange={(e) =>
                      setEditMatch({ ...editMatch, venue: e.target.value })
                    }
                    className="luxury-input px-2.5 py-2 text-xs"
                  />
                </label>
              </div>

              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <label className="flex flex-col gap-1">
                  <span className="text-[11px] text-zinc-400">Estado</span>
                  <select
                    value={editMatch.status || 'scheduled'}
                    onChange={(e) =>
                      setEditMatch({
                        ...editMatch,
                        status: e.target.value as MatchStatus,
                      })
                    }
                    className="luxury-input px-2.5 py-2 text-xs"
                  >
                    <option value="scheduled">Programado (Pendiente)</option>
                    <option value="live">En Vivo</option>
                    <option value="finished">Finalizado (Habilita stats)</option>
                    <option value="postponed">Pospuesto</option>
                  </select>
                </label>

                <label className="flex flex-col gap-1">
                  <span className="text-[11px] text-zinc-400">
                    Goles InterXI
                  </span>
                  <input
                    type="number"
                    min={0}
                    value={editMatch.interxi_score ?? 0}
                    onChange={(e) =>
                      setEditMatch({
                        ...editMatch,
                        interxi_score: Number(e.target.value),
                      })
                    }
                    className="luxury-input font-tabular px-2.5 py-2 text-xs"
                  />
                </label>

                <label className="flex flex-col gap-1">
                  <span className="text-[11px] text-zinc-400">Goles Rival</span>
                  <input
                    type="number"
                    min={0}
                    value={editMatch.opponent_score ?? 0}
                    onChange={(e) =>
                      setEditMatch({
                        ...editMatch,
                        opponent_score: Number(e.target.value),
                      })
                    }
                    className="luxury-input font-tabular px-2.5 py-2 text-xs"
                  />
                </label>

                <label className="flex flex-col gap-1">
                  <span className="text-[11px] text-zinc-400">Formación</span>
                  <select
                    value={editMatch.formation || '4-3-3'}
                    onChange={(e) =>
                      setEditMatch({ ...editMatch, formation: e.target.value })
                    }
                    className="luxury-input px-2.5 py-2 text-xs"
                  >
                    {Object.keys(FORMATIONS).map((f) => (
                      <option key={f} value={f}>
                        {f}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              {/* Full Team Telemetry */}
              <div className="space-y-3 border-t border-white/[0.07] pt-4">
                <p className="text-[11px] font-medium uppercase tracking-wider text-zinc-400">
                  Telemetría Colectiva (InterXI / Rival)
                </p>
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  <label className="flex flex-col gap-1">
                    <span className="text-[11px] text-zinc-400">
                      Posesión InterXI %
                    </span>
                    <input
                      type="number"
                      min={0}
                      max={100}
                      value={editMatch.possession ?? 50}
                      onChange={(e) =>
                        setEditMatch({
                          ...editMatch,
                          possession: Number(e.target.value),
                          opponent_possession: 100 - Number(e.target.value),
                        })
                      }
                      className="luxury-input font-tabular px-2.5 py-1.5 text-xs"
                    />
                  </label>

                  <label className="flex flex-col gap-1">
                    <span className="text-[11px] text-zinc-400">
                      Tiros Totales (InterXI / Rival)
                    </span>
                    <div className="flex gap-1.5">
                      <input
                        type="number"
                        min={0}
                        value={editMatch.team_shots ?? 0}
                        onChange={(e) =>
                          setEditMatch({
                            ...editMatch,
                            team_shots: Number(e.target.value),
                          })
                        }
                        className="luxury-input font-tabular w-1/2 px-2 py-1.5 text-xs"
                      />
                      <input
                        type="number"
                        min={0}
                        value={editMatch.opponent_shots ?? 0}
                        onChange={(e) =>
                          setEditMatch({
                            ...editMatch,
                            opponent_shots: Number(e.target.value),
                          })
                        }
                        className="luxury-input font-tabular w-1/2 px-2 py-1.5 text-xs"
                      />
                    </div>
                  </label>

                  <label className="flex flex-col gap-1">
                    <span className="text-[11px] text-zinc-400">
                      Tiros a Puerta (InterXI / Rival)
                    </span>
                    <div className="flex gap-1.5">
                      <input
                        type="number"
                        min={0}
                        value={editMatch.team_shots_on_target ?? 0}
                        onChange={(e) =>
                          setEditMatch({
                            ...editMatch,
                            team_shots_on_target: Number(e.target.value),
                          })
                        }
                        className="luxury-input font-tabular w-1/2 px-2 py-1.5 text-xs"
                      />
                      <input
                        type="number"
                        min={0}
                        value={editMatch.opponent_shots_on_target ?? 0}
                        onChange={(e) =>
                          setEditMatch({
                            ...editMatch,
                            opponent_shots_on_target: Number(e.target.value),
                          })
                        }
                        className="luxury-input font-tabular w-1/2 px-2 py-1.5 text-xs"
                      />
                    </div>
                  </label>

                  <label className="flex flex-col gap-1">
                    <span className="text-[11px] text-zinc-400">
                      Precisión Pase % (InterXI / Rival)
                    </span>
                    <div className="flex gap-1.5">
                      <input
                        type="number"
                        min={0}
                        max={100}
                        step="0.1"
                        value={editMatch.team_pass_accuracy ?? 0}
                        onChange={(e) =>
                          setEditMatch({
                            ...editMatch,
                            team_pass_accuracy: Number(e.target.value),
                          })
                        }
                        className="luxury-input font-tabular w-1/2 px-2 py-1.5 text-xs"
                      />
                      <input
                        type="number"
                        min={0}
                        max={100}
                        step="0.1"
                        value={editMatch.opponent_pass_accuracy ?? 0}
                        onChange={(e) =>
                          setEditMatch({
                            ...editMatch,
                            opponent_pass_accuracy: Number(e.target.value),
                          })
                        }
                        className="luxury-input font-tabular w-1/2 px-2 py-1.5 text-xs"
                      />
                    </div>
                  </label>

                  <label className="flex flex-col gap-1">
                    <span className="text-[11px] text-zinc-400">
                      Entradas (InterXI / Rival)
                    </span>
                    <div className="flex gap-1.5">
                      <input
                        type="number"
                        min={0}
                        value={editMatch.team_tackles ?? 0}
                        onChange={(e) =>
                          setEditMatch({
                            ...editMatch,
                            team_tackles: Number(e.target.value),
                          })
                        }
                        className="luxury-input font-tabular w-1/2 px-2 py-1.5 text-xs"
                      />
                      <input
                        type="number"
                        min={0}
                        value={editMatch.opponent_tackles ?? 0}
                        onChange={(e) =>
                          setEditMatch({
                            ...editMatch,
                            opponent_tackles: Number(e.target.value),
                          })
                        }
                        className="luxury-input font-tabular w-1/2 px-2 py-1.5 text-xs"
                      />
                    </div>
                  </label>

                  <label className="flex flex-col gap-1">
                    <span className="text-[11px] text-zinc-400">
                      xG Esperados (InterXI / Rival)
                    </span>
                    <div className="flex gap-1.5">
                      <input
                        type="number"
                        min={0}
                        step="0.01"
                        value={editMatch.team_xg ?? 0}
                        onChange={(e) =>
                          setEditMatch({
                            ...editMatch,
                            team_xg: Number(e.target.value),
                          })
                        }
                        className="luxury-input font-tabular w-1/2 px-2 py-1.5 text-xs"
                      />
                      <input
                        type="number"
                        min={0}
                        step="0.01"
                        value={editMatch.opponent_xg ?? 0}
                        onChange={(e) =>
                          setEditMatch({
                            ...editMatch,
                            opponent_xg: Number(e.target.value),
                          })
                        }
                        className="luxury-input font-tabular w-1/2 px-2 py-1.5 text-xs"
                      />
                    </div>
                  </label>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  <button
                    type="button"
                    onClick={() =>
                      setEditMatch({
                        ...editMatch,
                        is_locked: !editMatch.is_locked,
                      })
                    }
                    className={`flex items-center justify-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-medium ${
                      editMatch.is_locked
                        ? 'border-[#d4bf92]/45 bg-[#d4bf92]/10 text-[#d4bf92]'
                        : 'border-emerald-400/35 bg-emerald-500/10 text-emerald-300'
                    }`}
                  >
                    {editMatch.is_locked ? (
                      <>
                        <Lock className="h-3.5 w-3.5" /> Bloqueado (Solo Admin)
                      </>
                    ) : (
                      <>
                        <Unlock className="h-3.5 w-3.5" /> Abierto a jugadores
                      </>
                    )}
                  </button>
                </div>
              </div>

              <label className="flex flex-col gap-1">
                <span className="text-[11px] text-zinc-400">
                  Crónica / Resumen
                </span>
                <textarea
                  rows={2}
                  value={editMatch.summary ?? ''}
                  onChange={(e) =>
                    setEditMatch({ ...editMatch, summary: e.target.value })
                  }
                  className="luxury-input px-3 py-2 text-xs"
                />
              </label>

              <div className="grid gap-4 sm:grid-cols-2">
                <CloudinaryUploader
                  folder="interxi-fc/opponents"
                  accept="image/*"
                  label="Escudo del club rival"
                  currentUrl={editMatch.opponent_logo_url || null}
                  onUploaded={(res) =>
                    setEditMatch((prev) => ({
                      ...prev,
                      opponent_logo_url: res.url,
                      opponent_logo_public_id: res.publicId,
                    }))
                  }
                />

                <CloudinaryUploader
                  folder="interxi-fc/highlights"
                  accept="video/*"
                  label="Video resumen del partido"
                  currentUrl={editMatch.highlights_video_url || null}
                  currentType="video"
                  onUploaded={(res) =>
                    setEditMatch((prev) => ({
                      ...prev,
                      highlights_video_url: res.url,
                      highlights_public_id: res.publicId,
                    }))
                  }
                />
              </div>

              <div className="flex flex-wrap items-center justify-end gap-2">
                {editMatch.status === 'finished' && (
                  <button
                    type="button"
                    disabled={sendingDiscord}
                    onClick={() => handlePublishDiscord('match_result')}
                    className="pill-outline px-4 py-2 text-xs disabled:opacity-50"
                  >
                    <Send className="h-3.5 w-3.5 text-[#4f8bff]" />
                    Publicar Resultado en Discord
                  </button>
                )}
                <button type="submit" className="pill-primary px-5 py-2 text-xs">
                  <Save className="h-3.5 w-3.5" /> Guardar Partido
                </button>
              </div>
            </form>

            {/* LINEUP BUILDER */}
            <div className="editorial-card space-y-4 p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h4 className="flex items-center gap-2 text-sm font-medium uppercase tracking-wider text-[#4f8bff]">
                    <Users className="h-4 w-4" />
                    Alineación del Partido (Convocados)
                  </h4>
                  <p className="mt-1 text-xs text-zinc-400">
                    Los jugadores que añadas aquí serán los únicos que puedan subir/editar sus propias estadísticas cuando el partido esté Finalizado y Abierto.
                  </p>
                </div>

                <button
                  type="button"
                  disabled={lineup.length === 0 || sendingDiscord}
                  onClick={() => handlePublishDiscord('match_lineup')}
                  className="pill-outline shrink-0 px-4 py-2 text-xs disabled:opacity-50"
                >
                  <Send className="h-3.5 w-3.5 text-[#d4bf92]" />
                  Publicar Alineación en Discord ({lineup.length})
                </button>
              </div>

              {approvedPlayers.length === 0 ? (
                <p className="text-xs text-[#d4bf92]">
                  Aprueba al menos un jugador en la pestaña &ldquo;Jugadores&rdquo; para poder armar alineaciones.
                </p>
              ) : (
                <div className="grid gap-2.5 sm:grid-cols-4">
                  <select
                    value={addPlayerId}
                    onChange={(e) => setAddPlayerId(e.target.value)}
                    className="luxury-input px-2.5 py-2 text-xs"
                  >
                    {approvedPlayers.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.gamertag} ({p.primary_position})
                        {p.disciplinary_status === 'sanctioned'
                          ? ' · [SANCIONADO]'
                          : p.disciplinary_status === 'watch'
                          ? ' · [OBSERVACIÓN]'
                          : ''}
                      </option>
                    ))}
                  </select>

                  <select
                    value={addRole}
                    onChange={(e) =>
                      setAddRole(e.target.value as 'starter' | 'sub')
                    }
                    className="luxury-input px-2.5 py-2 text-xs"
                  >
                    <option value="starter">Titular (En cancha)</option>
                    <option value="sub">Suplente (Banquillo)</option>
                  </select>

                  <select
                    value={addSlotIndex}
                    onChange={(e) => setAddSlotIndex(Number(e.target.value))}
                    className="luxury-input px-2.5 py-2 text-xs"
                  >
                    {slots.map((slot, idx) => (
                      <option key={slot.slotId} value={idx}>
                        Slot {idx + 1}: {slot.label}
                      </option>
                    ))}
                  </select>

                  <button
                    type="button"
                    onClick={handleAddToLineup}
                    className="pill-outline px-3 py-2 text-xs"
                  >
                    <UserPlus className="h-3.5 w-3.5 text-[#4f8bff]" />{' '}
                    Convocar
                  </button>
                </div>
              )}

              {loadingLineup ? (
                <p className="text-xs text-zinc-400">Cargando alineación...</p>
              ) : lineup.length === 0 ? (
                <p className="text-xs text-zinc-500">
                  Aún no hay jugadores convocados en este partido.
                </p>
              ) : (
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-zinc-400">
                    <span>
                      Si alguien no se presentó, usa el botón de ausencia:
                    </span>
                    <label className="inline-flex items-center gap-1.5">
                      <span>Visibilidad de ausencia:</span>
                      <select
                        value={absenceVisibility}
                        onChange={(e) =>
                          setAbsenceVisibility(e.target.value as NoteVisibility)
                        }
                        className="luxury-input px-2 py-1 text-[11px]"
                      >
                        <option value="private">Privado (Solo Admins)</option>
                        <option value="public">Público (Visible al jugador)</option>
                      </select>
                    </label>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {lineup.map((row) => (
                      <div
                        key={row.id}
                        className="flex items-center gap-2 rounded-full border border-white/15 bg-[#07080b] px-3.5 py-1.5 text-xs"
                      >
                        <span className="font-tabular font-semibold text-[#4f8bff]">
                          {row.pitch_position}
                        </span>
                        <span className="font-medium text-white">
                          {row.player?.gamertag || 'Jugador'}
                        </span>
                        <span className="text-[11px] text-zinc-500">
                          ({row.lineup_role === 'starter' ? 'Titular' : 'Sup'})
                        </span>
                        <button
                          type="button"
                          title="Registrar ausencia a este partido"
                          onClick={() => handleMarkAbsence(row)}
                          className="ml-1 inline-flex items-center gap-1 rounded-full border border-amber-400/35 bg-amber-500/10 px-2 py-0.5 text-[10px] text-amber-300 transition hover:bg-amber-500/20"
                        >
                          <AlertTriangle className="h-2.5 w-2.5" />
                          Ausencia
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRemoveFromLineup(row.id)}
                          className="ml-0.5 text-zinc-500 transition hover:text-rose-400"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
