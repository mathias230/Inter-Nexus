'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  AlertTriangle,
  ArrowLeft,
  Award,
  Crown,
  Edit3,
  Eye,
  Save,
  Shield,
  Sparkles,
  X,
} from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { triggerRevalidate } from '@/lib/revalidate';
import {
  fetchTakenJerseys,
  findJerseyConflict,
  translateJerseyDbError,
  type TakenJersey,
} from '@/lib/jerseys';
import { POSITIONS } from '@/lib/formations';
import type {
  Match,
  MatchPlayerStat,
  PlayerCareerAggregates,
  PlayerNote,
  Profile,
} from '@/types/database';
import { useAuth } from './AuthProvider';
import { StatRadar } from './StatRadar';
import { CloudinaryUploader } from './CloudinaryUploader';

interface PlayerStatWithMatch extends MatchPlayerStat {
  match?: Match | null;
}

interface PlayerProfileClientProps {
  initialPlayer: Profile;
  aggregates: PlayerCareerAggregates;
  matchHistory: PlayerStatWithMatch[];
}

export function PlayerProfileClient({
  initialPlayer,
  aggregates,
  matchHistory,
}: PlayerProfileClientProps) {
  const router = useRouter();
  const { user, profile: currentUserProfile, refreshProfile } = useAuth();
  const [player, setPlayer] = useState<Profile>(initialPlayer);
  const [prevInitialPlayer, setPrevInitialPlayer] = useState(initialPlayer);
  if (initialPlayer !== prevInitialPlayer) {
    setPrevInitialPlayer(initialPlayer);
    setPlayer(initialPlayer);
  }
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [takenJerseys, setTakenJerseys] = useState<TakenJersey[]>([]);
  const [visibleNotes, setVisibleNotes] = useState<PlayerNote[]>([]);

  useEffect(() => {
    if (!editing) return;
    let active = true;
    const loadJerseys = async () => {
      const taken = await fetchTakenJerseys();
      if (active) setTakenJerseys(taken);
    };
    void loadJerseys();

    const onRealtime = (ev: Event) => {
      const detail = (ev as CustomEvent<{ table?: string }>).detail;
      if (detail?.table === 'profiles') {
        void loadJerseys();
      }
    };
    window.addEventListener('interxi:realtime', onRealtime);
    return () => {
      active = false;
      window.removeEventListener('interxi:realtime', onRealtime);
    };
  }, [editing]);

  const isSelf = user?.id === player.id;
  const isAdmin =
    currentUserProfile?.role === 'admin' &&
    currentUserProfile?.status === 'approved';
  const canEdit = isSelf || isAdmin;

  useEffect(() => {
    if (!isSelf && !isAdmin) return;
    let cancelled = false;
    const supabase = createClient();
    let query = supabase
      .from('player_notes')
      .select('*, author:profiles!player_notes_author_id_fkey(id, gamertag)')
      .eq('player_id', player.id)
      .order('created_at', { ascending: false });

    if (!isAdmin) {
      query = query.eq('visibility', 'public');
    }

    query.then(({ data }) => {
      if (!cancelled && data) {
        setVisibleNotes(data as PlayerNote[]);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [isAdmin, isSelf, player.id]);

  const [form, setForm] = useState({
    gamertag: player.gamertag,
    full_name: player.full_name ?? '',
    jersey_number: player.jersey_number ?? 10,
    primary_position: player.primary_position,
    secondary_position: player.secondary_position ?? '',
    nationality: player.nationality ?? 'Internacional',
    preferred_foot: player.preferred_foot ?? 'Derecho',
    bio: player.bio ?? '',
    avatar_url: player.avatar_url ?? '',
    avatar_public_id: player.avatar_public_id ?? '',
  });

  const jerseyConflict = findJerseyConflict(
    takenJerseys,
    form.jersey_number,
    player.id
  );

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const latestTaken = await fetchTakenJerseys();
      setTakenJerseys(latestTaken);
      const conflict = findJerseyConflict(
        latestTaken,
        form.jersey_number,
        player.id
      );
      if (conflict) {
        throw new Error(
          `El dorsal #${form.jersey_number} ya está ocupado por ${conflict.owner_gamertag}. Elige otro número.`
        );
      }

      const supabase = createClient();
      const { data, error: updateErr } = await supabase
        .from('profiles')
        .update({
          gamertag: form.gamertag.trim(),
          full_name: form.full_name.trim() || null,
          jersey_number: Number(form.jersey_number) || null,
          primary_position: form.primary_position,
          secondary_position: form.secondary_position || null,
          nationality: form.nationality.trim() || null,
          preferred_foot: form.preferred_foot as Profile['preferred_foot'],
          bio: form.bio.trim() || null,
          avatar_url: form.avatar_url || null,
          avatar_public_id: form.avatar_public_id || null,
        })
        .eq('id', player.id)
        .select('*')
        .single();

      if (updateErr) throw new Error(translateJerseyDbError(updateErr.message));

      setPlayer(data as Profile);
      setEditing(false);
      await refreshProfile();
      await triggerRevalidate([`/players/${player.id}`, '/squad']);
      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error
          ? translateJerseyDbError(err.message)
          : 'No se pudo actualizar el perfil.'
      );
    } finally {
      setSaving(false);
    }
  };

  const radarMetrics = [
    {
      label: 'VAL',
      value: Math.min(100, (aggregates.avgRating / 10) * 100),
      display: aggregates.avgRating ? aggregates.avgRating.toFixed(1) : '0.0',
    },
    {
      label: 'GOL',
      value: Math.min(100, aggregates.totalGoals * 8 + 15),
      display: String(aggregates.totalGoals),
    },
    {
      label: 'ASI',
      value: Math.min(100, aggregates.totalAssists * 8 + 15),
      display: String(aggregates.totalAssists),
    },
    {
      label: 'PAS%',
      value: Math.min(100, aggregates.avgPassAccuracy || 20),
      display: `${aggregates.avgPassAccuracy.toFixed(0)}%`,
    },
    {
      label: 'REG',
      value: Math.min(100, aggregates.totalDribbles * 3 + 15),
      display: String(aggregates.totalDribbles),
    },
    {
      label: 'DEF',
      value: Math.min(
        100,
        (aggregates.totalTackles +
          aggregates.totalInterceptions +
          aggregates.totalSaves) *
          2.5 +
          15
      ),
      display: String(
        aggregates.totalTackles +
          aggregates.totalInterceptions +
          aggregates.totalSaves
      ),
    },
  ];

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:space-y-8 sm:px-6 sm:py-10 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/squad"
          className="inline-flex items-center gap-1.5 rounded-full border border-white/15 px-4 py-1.5 text-xs text-zinc-300 transition hover:border-white/40 hover:text-white"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Volver a Plantilla
        </Link>

        {canEdit && (
          <button
            type="button"
            onClick={() => setEditing((v) => !v)}
            className="pill-outline px-4 py-1.5 text-xs"
          >
            {editing ? (
              <X className="h-3.5 w-3.5" />
            ) : (
              <Edit3 className="h-3.5 w-3.5 text-[#4f8bff]" />
            )}
            {editing ? 'Cerrar edición' : 'Editar Perfil / Foto'}
          </button>
        )}
      </div>

      {/* HERO PROFILE */}
      <section className="editorial-card grid items-center gap-8 p-5 sm:p-8 lg:grid-cols-12">
        <div className="flex min-w-0 flex-col items-center gap-4 lg:col-span-4">
          <div className="relative flex aspect-[4/4.3] w-48 max-w-full items-center justify-center overflow-hidden rounded-2xl border border-white/15 bg-[#090b10] sm:w-56">
            {player.avatar_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={player.avatar_url}
                alt={player.gamertag}
                className="h-full w-full object-cover"
              />
            ) : (
              <Shield className="h-16 w-16 text-zinc-700" />
            )}
            <span className="font-tabular absolute right-3 top-3 rounded-full border border-white/15 bg-[#07080b]/85 px-2.5 py-0.5 text-xs text-white">
              #{player.jersey_number ?? '--'}
            </span>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2">
            <span className="rounded-full border border-[#4f8bff]/35 bg-[#4f8bff]/10 px-3.5 py-1 text-xs font-medium text-[#9cc0ff]">
              {player.primary_position}
              {player.secondary_position
                ? ` / ${player.secondary_position}`
                : ''}
            </span>
            {player.is_captain && (
              <span className="inline-flex items-center gap-1 rounded-full border border-[#d4bf92]/40 bg-[#d4bf92]/10 px-3.5 py-1 text-xs font-medium text-[#d4bf92]">
                <Crown className="h-3.5 w-3.5" /> Capitán
              </span>
            )}
          </div>
        </div>

        <div className="min-w-0 space-y-5 lg:col-span-5">
          <div className="text-center lg:text-left">
            <p className="text-xs uppercase tracking-[0.22em] text-zinc-500">
              Ficha Oficial · InterXI FC
            </p>
            <h1 className="mt-1 text-3xl font-light text-white sm:text-4xl">
              {player.gamertag}
            </h1>
            <p className="mt-0.5 text-sm text-zinc-400">
              {player.full_name || 'Jugador Oficial de InterXI FC'}
            </p>
          </div>

          <p className="text-center text-sm leading-relaxed text-zinc-300 lg:text-left">
            {player.bio ||
              'Miembro oficial de la escuadra InterXI FC · Milano Eternal.'}
          </p>

          <div className="grid grid-cols-2 gap-3 text-xs sm:grid-cols-3">
            <div className="rounded-xl border border-white/[0.07] bg-[#07080b] p-3">
              <span className="text-[10px] uppercase tracking-wider text-zinc-500">
                Nacionalidad
              </span>
              <p className="mt-0.5 truncate font-medium text-white">
                {player.nationality || 'Internacional'}
              </p>
            </div>
            <div className="rounded-xl border border-white/[0.07] bg-[#07080b] p-3">
              <span className="text-[10px] uppercase tracking-wider text-zinc-500">
                Pie Hábil
              </span>
              <p className="mt-0.5 font-medium text-white">
                {player.preferred_foot || 'Derecho'}
              </p>
            </div>
            <div className="col-span-2 rounded-xl border border-[#d4bf92]/25 bg-[#07080b] p-3 sm:col-span-1">
              <span className="text-[10px] uppercase tracking-wider text-zinc-500">
                Premios MVP
              </span>
              <p className="font-tabular mt-0.5 flex items-center gap-1 font-semibold text-[#d4bf92]">
                <Award className="h-3.5 w-3.5" /> {aggregates.mvpCount}
              </p>
            </div>
          </div>
        </div>

        <div className="flex min-w-0 justify-center overflow-hidden lg:col-span-3">
          <StatRadar metrics={radarMetrics} size={210} />
        </div>
      </section>

      {/* PUBLIC NOTES / DISCIPLINE NOTICE FOR SELF OR ADMIN */}
      {(isSelf || isAdmin) &&
        ((player.disciplinary_status &&
          player.disciplinary_status !== 'ok' &&
          (isAdmin || player.disciplinary_visibility === 'public')) ||
          visibleNotes.length > 0) && (
          <section className="editorial-card space-y-4 p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.07] pb-3">
              <div className="flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 text-[#d4bf92]" />
                <h2 className="text-sm font-medium uppercase tracking-wider text-white">
                  Avisos y Notas del Club
                </h2>
              </div>

              {player.disciplinary_status &&
                player.disciplinary_status !== 'ok' &&
                (isAdmin || player.disciplinary_visibility === 'public') && (
                  <span
                    className={`rounded-full border px-3 py-0.5 text-xs font-medium ${
                      player.disciplinary_status === 'sanctioned'
                        ? 'border-rose-400/40 bg-rose-500/15 text-rose-300'
                        : 'border-amber-400/40 bg-amber-500/15 text-amber-300'
                    }`}
                  >
                    {player.disciplinary_status === 'sanctioned'
                      ? 'Sancionado'
                      : 'En observación'}
                  </span>
                )}
            </div>

            {visibleNotes.length > 0 && (
              <div className="space-y-2.5">
                {visibleNotes.map((n) => (
                  <div
                    key={n.id}
                    className="rounded-xl border border-white/10 bg-[#07080b] p-3.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                      <span className="font-medium uppercase tracking-wider text-[#d4bf92]">
                        {n.note_type === 'warning'
                          ? 'Advertencia'
                          : n.note_type === 'absence'
                          ? 'Ausencia a partido'
                          : n.note_type === 'inactivity'
                          ? 'Inactividad'
                          : n.note_type === 'praise'
                          ? 'Reconocimiento'
                          : 'Nota'}
                      </span>
                      <div className="flex items-center gap-2 text-zinc-500">
                        {isAdmin && (
                          <span className="inline-flex items-center gap-1 text-[10px] text-zinc-400">
                            <Eye className="h-3 w-3" />
                            {n.visibility === 'public' ? 'Público' : 'Privado'}
                          </span>
                        )}
                        <span>
                          {new Date(n.created_at).toLocaleDateString('es-ES', {
                            day: '2-digit',
                            month: 'short',
                            year: 'numeric',
                          })}
                        </span>
                      </div>
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed text-zinc-200">
                      {n.content}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

      {/* EDIT SELF PROFILE PANEL */}
      {editing && canEdit && (
        <form onSubmit={handleSave} className="editorial-card space-y-5 p-5 sm:p-6">
          <h2 className="flex items-center gap-2 text-base font-medium text-white">
            <Sparkles className="h-4 w-4 text-[#4f8bff]" />
            Actualizar Perfil del Jugador
          </h2>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <label className="flex flex-col gap-1.5">
              <span className="text-xs text-zinc-400">Gamertag / Apodo</span>
              <input
                type="text"
                required
                value={form.gamertag}
                onChange={(e) => setForm({ ...form, gamertag: e.target.value })}
                className="luxury-input px-3 py-2 text-sm"
              />
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="text-xs text-zinc-400">Nombre Completo</span>
              <input
                type="text"
                value={form.full_name}
                onChange={(e) =>
                  setForm({ ...form, full_name: e.target.value })
                }
                className="luxury-input px-3 py-2 text-sm"
              />
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="flex items-center justify-between gap-2 text-xs text-zinc-400">
                <span>Dorsal (1-99)</span>
                {form.jersey_number >= 1 && form.jersey_number <= 99 && (
                  <span
                    className={
                      jerseyConflict
                        ? 'font-medium text-rose-400'
                        : 'font-medium text-emerald-400'
                    }
                  >
                    {jerseyConflict ? 'Ocupado' : 'Disponible'}
                  </span>
                )}
              </span>
              <input
                type="number"
                min={1}
                max={99}
                value={form.jersey_number || ''}
                onChange={(e) =>
                  setForm({ ...form, jersey_number: Number(e.target.value) })
                }
                className={`luxury-input font-tabular px-3 py-2 text-sm ${
                  jerseyConflict ? 'border-rose-500/60 focus:border-rose-400' : ''
                }`}
              />
              {jerseyConflict && (
                <span className="text-[11px] text-rose-400">
                  Ocupado por {jerseyConflict.owner_gamertag}. No se puede guardar con este número.
                </span>
              )}
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="text-xs text-zinc-400">Posición Principal</span>
              <select
                value={form.primary_position}
                onChange={(e) =>
                  setForm({ ...form, primary_position: e.target.value })
                }
                className="luxury-input px-3 py-2 text-sm"
              >
                {POSITIONS.map((pos) => (
                  <option key={pos} value={pos}>
                    {pos}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="text-xs text-zinc-400">Posición Secundaria</span>
              <select
                value={form.secondary_position}
                onChange={(e) =>
                  setForm({ ...form, secondary_position: e.target.value })
                }
                className="luxury-input px-3 py-2 text-sm"
              >
                <option value="">Ninguna</option>
                {POSITIONS.map((pos) => (
                  <option key={pos} value={pos}>
                    {pos}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="text-xs text-zinc-400">Nacionalidad / País</span>
              <input
                type="text"
                value={form.nationality}
                onChange={(e) =>
                  setForm({ ...form, nationality: e.target.value })
                }
                placeholder="Ej. Colombia, España, Argentina"
                className="luxury-input px-3 py-2 text-sm"
              />
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="text-xs text-zinc-400">Pie Hábil</span>
              <select
                value={form.preferred_foot || 'Derecho'}
                onChange={(e) =>
                  setForm({
                    ...form,
                    preferred_foot: e.target.value as
                      | 'Derecho'
                      | 'Izquierdo'
                      | 'Ambidiestro',
                  })
                }
                className="luxury-input px-3 py-2 text-sm"
              >
                <option value="Derecho">Derecho</option>
                <option value="Izquierdo">Izquierdo</option>
                <option value="Ambidiestro">Ambidiestro</option>
              </select>
            </label>
            <label className="flex flex-col gap-1.5 sm:col-span-2 lg:col-span-3">
              <span className="text-xs text-zinc-400">
                Biografía / Estilo de Juego
              </span>
              <textarea
                rows={2}
                value={form.bio}
                onChange={(e) => setForm({ ...form, bio: e.target.value })}
                className="luxury-input px-3 py-2 text-sm"
              />
            </label>
          </div>

          <CloudinaryUploader
            folder="interxi-fc/avatars"
            accept="image/*"
            label="Subir foto de perfil"
            helperText="JPG, PNG o WEBP recomendado"
            currentUrl={form.avatar_url || null}
            onUploaded={(res) =>
              setForm((prev) => ({
                ...prev,
                avatar_url: res.url,
                avatar_public_id: res.publicId,
              }))
            }
          />

          {error && (
            <p className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">
              {error}
            </p>
          )}

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={saving || Boolean(jerseyConflict)}
              className="pill-primary w-full px-6 py-2.5 text-xs disabled:opacity-60 sm:w-auto"
            >
              <Save className="h-3.5 w-3.5" />
              {saving ? 'Guardando...' : 'Guardar Cambios'}
            </button>
          </div>
        </form>
      )}

      {/* CAREER TOTALS GRID */}
      <section className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-8">
        {[
          { label: 'Partidos', value: aggregates.matchesPlayed },
          { label: 'Val. Media', value: aggregates.avgRating.toFixed(2) },
          { label: 'Goles', value: aggregates.totalGoals },
          { label: 'Asistencias', value: aggregates.totalAssists },
          { label: 'Pases %', value: `${aggregates.avgPassAccuracy.toFixed(1)}%` },
          { label: 'Regates', value: aggregates.totalDribbles },
          { label: 'Entradas', value: aggregates.totalTackles },
          { label: 'Atajadas', value: aggregates.totalSaves },
        ].map((kpi) => (
          <div key={kpi.label} className="editorial-card p-3.5 text-center">
            <div className="font-tabular text-xl font-medium text-white">
              {kpi.value}
            </div>
            <div className="mt-0.5 text-[10px] uppercase tracking-wider text-zinc-500">
              {kpi.label}
            </div>
          </div>
        ))}
      </section>

      {/* MATCH-BY-MATCH LOG (MOBILE CARDS + DESKTOP TABLE) */}
      <section className="editorial-card p-5 sm:p-6">
        <h2 className="mb-4 text-xl font-light text-white">
          Historial de Partidos Jugados
        </h2>

        {matchHistory.length === 0 ? (
          <p className="text-sm text-zinc-400">
            Este jugador todavía no tiene partidos finalizados registrados.
          </p>
        ) : (
          <>
            {/* Mobile view */}
            <div className="space-y-3 md:hidden">
              {matchHistory.map((item) => (
                <div
                  key={item.id}
                  className="rounded-xl border border-white/[0.08] bg-[#07080b]/80 p-4"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate font-medium text-white">
                        InterXI {item.match?.interxi_score ?? 0} -{' '}
                        {item.match?.opponent_score ?? 0}{' '}
                        {item.match?.opponent_name}
                      </p>
                      <p className="text-[11px] text-zinc-500">
                        {item.pitch_position} ·{' '}
                        {item.lineup_role === 'starter'
                          ? 'Titular'
                          : 'Suplente'}{' '}
                        · {item.minutes_played}&apos;
                      </p>
                    </div>
                    <span className="font-tabular rounded-full border border-white/15 px-2.5 py-0.5 text-xs font-semibold text-white">
                      {item.rating ? Number(item.rating).toFixed(1) : '—'}
                    </span>
                  </div>
                  <div className="mt-3 flex items-center justify-between text-xs text-zinc-400">
                    <span className="font-tabular">
                      {item.goals}G · {item.assists}A ·{' '}
                      {Number(item.pass_accuracy || 0).toFixed(0)}% Pase
                    </span>
                    {item.match && (
                      <Link
                        href={`/matches/${item.match.id}`}
                        className="text-[#4f8bff] hover:underline"
                      >
                        Ver partido →
                      </Link>
                    )}
                  </div>
                </div>
              ))}
            </div>

            {/* Desktop view */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full min-w-[700px] text-left text-xs">
                <thead>
                  <tr className="border-b border-white/[0.07] text-[11px] uppercase tracking-wider text-zinc-400">
                    <th className="py-3 pr-3 font-medium">Partido</th>
                    <th className="px-2 py-3 text-center font-medium">Pos</th>
                    <th className="px-2 py-3 text-center font-medium">Val</th>
                    <th className="px-2 py-3 text-center font-medium">G</th>
                    <th className="px-2 py-3 text-center font-medium">A</th>
                    <th className="px-2 py-3 text-center font-medium">
                      Pases %
                    </th>
                    <th className="px-2 py-3 text-center font-medium">Ent</th>
                    <th className="px-2 py-3 text-center font-medium">Ataj</th>
                    <th className="py-3 pl-2 text-right font-medium">Ficha</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.06]">
                  {matchHistory.map((item) => (
                    <tr key={item.id} className="hover:bg-white/[0.02]">
                      <td className="py-3.5 pr-3">
                        <p className="font-medium text-white">
                          InterXI {item.match?.interxi_score ?? 0} -{' '}
                          {item.match?.opponent_score ?? 0}{' '}
                          {item.match?.opponent_name}
                        </p>
                        <p className="text-[11px] text-zinc-500">
                          {item.lineup_role === 'starter'
                            ? 'Titular'
                            : 'Suplente'}{' '}
                          · {item.minutes_played}&apos;
                        </p>
                      </td>
                      <td className="font-tabular px-2 py-3.5 text-center text-[#4f8bff]">
                        {item.pitch_position}
                      </td>
                      <td className="font-tabular px-2 py-3.5 text-center font-semibold text-white">
                        {item.rating ? Number(item.rating).toFixed(1) : '—'}
                      </td>
                      <td className="font-tabular px-2 py-3.5 text-center text-white">
                        {item.goals}
                      </td>
                      <td className="font-tabular px-2 py-3.5 text-center text-zinc-200">
                        {item.assists}
                      </td>
                      <td className="font-tabular px-2 py-3.5 text-center text-zinc-400">
                        {Number(item.pass_accuracy || 0).toFixed(0)}%
                      </td>
                      <td className="font-tabular px-2 py-3.5 text-center text-zinc-400">
                        {item.tackles}
                      </td>
                      <td className="font-tabular px-2 py-3.5 text-center text-zinc-400">
                        {item.saves}
                      </td>
                      <td className="py-3.5 pl-2 text-right">
                        {item.match && (
                          <Link
                            href={`/matches/${item.match.id}`}
                            className="rounded-full border border-white/15 px-3 py-1 text-[11px] text-zinc-200 transition hover:border-white/40 hover:text-white"
                          >
                            Ver partido
                          </Link>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </section>
    </div>
  );
}
