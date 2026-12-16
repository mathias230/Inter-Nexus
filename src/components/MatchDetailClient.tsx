'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  CheckCircle2,
  Crown,
  Edit3,
  Eye,
  Film,
  ImagePlus,
  Lock,
  Save,
  Send,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Unlock,
  X,
} from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { triggerRevalidate } from '@/lib/revalidate';
import { notifyDiscord } from '@/lib/discord';
import type { Match, MatchPlayerStat } from '@/types/database';
import { useAuth } from './AuthProvider';
import { ClubCrest } from './ClubCrest';
import { CountdownClock } from './CountdownClock';
import { TacticalPitch } from './TacticalPitch';
import { CloudinaryUploader } from './CloudinaryUploader';
import { MatchdayPosterModal } from './MatchdayPosterModal';

interface MatchDetailClientProps {
  initialMatch: Match;
  initialStats: MatchPlayerStat[];
}

export function MatchDetailClient({
  initialMatch,
  initialStats,
}: MatchDetailClientProps) {
  const router = useRouter();
  const { user, profile } = useAuth();
  const [match, setMatch] = useState<Match>(initialMatch);
  const [prevInitialMatch, setPrevInitialMatch] = useState(initialMatch);
  if (initialMatch !== prevInitialMatch) {
    setPrevInitialMatch(initialMatch);
    setMatch(initialMatch);
  }
  const [stats, setStats] = useState<MatchPlayerStat[]>(initialStats);
  const [prevInitialStats, setPrevInitialStats] = useState(initialStats);
  if (initialStats !== prevInitialStats) {
    setPrevInitialStats(initialStats);
    setStats(initialStats);
  }
  const [selectedPlayerId, setSelectedPlayerId] = useState<string | null>(null);
  const [editingRow, setEditingRow] = useState<MatchPlayerStat | null>(null);
  const [previewEvidence, setPreviewEvidence] = useState<{
    url: string;
    gamertag: string;
  } | null>(null);
  const [saving, setSaving] = useState(false);
  const [sendingDiscord, setSendingDiscord] = useState(false);
  const [posterOpen, setPosterOpen] = useState(false);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);

  const refreshLiveMatch = useCallback(async () => {
    const supabase = createClient();
    const [mRes, sRes] = await Promise.all([
      supabase
        .from('matches')
        .select('*, league:leagues(*)')
        .eq('id', initialMatch.id)
        .maybeSingle(),
      supabase
        .from('match_player_stats')
        .select('*, player:profiles(*)')
        .eq('match_id', initialMatch.id)
        .order('lineup_role', { ascending: true })
        .order('rating', { ascending: false, nullsFirst: false }),
    ]);

    if (mRes.data) setMatch(mRes.data as Match);
    if (sRes.data) setStats(sRes.data as MatchPlayerStat[]);
  }, [initialMatch.id]);

  useEffect(() => {
    const onRealtime = (ev: Event) => {
      const detail = (ev as CustomEvent<{ table?: string }>).detail;
      if (
        detail?.table === 'matches' ||
        detail?.table === 'match_player_stats' ||
        detail?.table === 'profiles'
      ) {
        void refreshLiveMatch();
      }
    };
    window.addEventListener('interxi:realtime', onRealtime);
    return () => window.removeEventListener('interxi:realtime', onRealtime);
  }, [refreshLiveMatch]);

  const handleDiscordNotify = async (
    type: 'match_result' | 'match_lineup'
  ) => {
    setSendingDiscord(true);
    setSaveError(null);
    const res = await notifyDiscord({
      type,
      matchId: match.id,
      manual: true,
    });
    setSendingDiscord(false);
    if (res.sent) {
      setSaveMessage(
        type === 'match_lineup'
          ? 'Alineación publicada en Discord.'
          : 'Resultado, goles, asistencias y MVP publicados en Discord.'
      );
    } else {
      setSaveError(
        res.error ||
          res.reason ||
          'Configura primero tu Webhook en Admin → Discord.'
      );
    }
  };

  const isAdmin =
    Boolean(profile) &&
    profile?.role === 'admin' &&
    profile?.status === 'approved';

  const isApprovedPlayer =
    Boolean(profile) && profile?.status === 'approved';

  const myRow = useMemo(() => {
    if (!user) return null;
    return stats.find((s) => s.player_id === user.id) ?? null;
  }, [stats, user]);

  const canPlayerEditSelf =
    isApprovedPlayer &&
    Boolean(myRow) &&
    match.status === 'finished' &&
    !match.is_locked;

  const canEditRow = (row: MatchPlayerStat) => {
    if (isAdmin) return true;
    return canPlayerEditSelf && user?.id === row.player_id;
  };

  const [formState, setFormState] = useState({
    minutes_played: 90,
    rating: 7.5,
    goals: 0,
    assists: 0,
    shots: 0,
    shots_on_target: 0,
    passes_completed: 0,
    passes_attempted: 0,
    pass_accuracy: 0,
    dribbles: 0,
    tackles: 0,
    interceptions: 0,
    saves: 0,
    yellow_cards: 0,
    red_cards: 0,
    is_mvp: false,
    evidence_url: '',
    evidence_public_id: '',
  });

  const openEditor = (row: MatchPlayerStat) => {
    setSaveError(null);
    setSaveMessage(null);
    setEditingRow(row);
    setFormState({
      minutes_played: row.minutes_played ?? 90,
      rating: row.rating ?? 7.5,
      goals: row.goals ?? 0,
      assists: row.assists ?? 0,
      shots: row.shots ?? 0,
      shots_on_target: row.shots_on_target ?? 0,
      passes_completed: row.passes_completed ?? 0,
      passes_attempted: row.passes_attempted ?? 0,
      pass_accuracy: Number(row.pass_accuracy ?? 0),
      dribbles: row.dribbles ?? 0,
      tackles: row.tackles ?? 0,
      interceptions: row.interceptions ?? 0,
      saves: row.saves ?? 0,
      yellow_cards: row.yellow_cards ?? 0,
      red_cards: row.red_cards ?? 0,
      is_mvp: Boolean(row.is_mvp),
      evidence_url: row.evidence_url ?? '',
      evidence_public_id: row.evidence_public_id ?? '',
    });
  };

  const handleSaveStats = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingRow) return;

    setSaving(true);
    setSaveError(null);
    try {
      const supabase = createClient();
      const computedAcc =
        formState.passes_attempted > 0 && formState.pass_accuracy === 0
          ? Number(
              (
                (formState.passes_completed / formState.passes_attempted) *
                100
              ).toFixed(1)
            )
          : formState.pass_accuracy;

      const payload = {
        minutes_played: Number(formState.minutes_played),
        rating: Number(formState.rating),
        goals: Number(formState.goals),
        assists: Number(formState.assists),
        shots: Number(formState.shots),
        shots_on_target: Number(formState.shots_on_target),
        passes_completed: Number(formState.passes_completed),
        passes_attempted: Number(formState.passes_attempted),
        pass_accuracy: Number(computedAcc),
        dribbles: Number(formState.dribbles),
        tackles: Number(formState.tackles),
        interceptions: Number(formState.interceptions),
        saves: Number(formState.saves),
        yellow_cards: Number(formState.yellow_cards),
        red_cards: Number(formState.red_cards),
        is_mvp: Boolean(formState.is_mvp),
        evidence_url: formState.evidence_url || null,
        evidence_public_id: formState.evidence_public_id || null,
      };

      const { data, error } = await supabase
        .from('match_player_stats')
        .update(payload)
        .eq('id', editingRow.id)
        .select('*, player:profiles(*)')
        .single();

      if (error) {
        throw new Error(error.message);
      }

      setStats((prev) =>
        prev.map((row) =>
          row.id === editingRow.id ? (data as MatchPlayerStat) : row
        )
      );
      setEditingRow(null);
      setSaveMessage('Estadísticas guardadas correctamente.');
      await triggerRevalidate([`/matches/${match.id}`, `/players/${editingRow.player_id}`, '/squad']);
      router.refresh();
    } catch (err) {
      setSaveError(
        err instanceof Error
          ? err.message
          : 'Error al guardar las estadísticas.'
      );
    } finally {
      setSaving(false);
    }
  };

  const teamBars = [
    {
      label: 'Posesión (%)',
      home: match.possession ?? 50,
      away: match.opponent_possession ?? 50,
    },
    {
      label: 'Tiros Totales',
      home: match.team_shots ?? 0,
      away: match.opponent_shots ?? 0,
    },
    {
      label: 'Tiros a Puerta',
      home: match.team_shots_on_target ?? 0,
      away: match.opponent_shots_on_target ?? 0,
    },
    {
      label: 'Precisión Pase (%)',
      home: Number(match.team_pass_accuracy ?? 0),
      away: Number(match.opponent_pass_accuracy ?? 0),
    },
    {
      label: 'Entradas Ganadas',
      home: match.team_tackles ?? 0,
      away: match.opponent_tackles ?? 0,
    },
    {
      label: 'Goles Esperados (xG)',
      home: Number(match.team_xg ?? 0),
      away: Number(match.opponent_xg ?? 0),
    },
  ];

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:space-y-8 sm:px-6 sm:py-10 lg:px-8">
      {/* Top Breadcrumb */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/matches"
          className="inline-flex items-center gap-1.5 rounded-full border border-white/15 px-4 py-1.5 text-xs text-zinc-300 transition hover:border-white/40 hover:text-white"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Volver a Partidos
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setPosterOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#4f8bff]/40 bg-[#4f8bff]/10 px-4 py-1.5 text-xs font-medium text-[#9cc0ff] transition hover:bg-[#4f8bff]/20"
          >
            <ImagePlus className="h-3.5 w-3.5" />
            Generar Matchday
          </button>

          {isAdmin && (
            <Link
              href="/admin"
              className="inline-flex items-center gap-1.5 rounded-full border border-[#d4bf92]/40 bg-[#d4bf92]/10 px-4 py-1.5 text-xs font-medium text-[#d4bf92] transition hover:bg-[#d4bf92]/20"
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              Gestionar en Admin
            </Link>
          )}
        </div>
      </div>

      {/* SCOREBOARD HERO */}
      <section className="editorial-card overflow-hidden p-5 sm:p-8">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.07] pb-4 text-xs">
          <div className="flex flex-wrap items-center gap-2 text-zinc-400">
            <span className="font-medium text-[#4f8bff]">
              {match.league?.name || 'Competición Oficial'}
            </span>
            <span>·</span>
            <span>{match.venue || 'EA FC Clubes Pro'}</span>
          </div>

          <div>
            {match.status === 'finished' ? (
              <span
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs ${
                  match.is_locked
                    ? 'border-white/15 bg-white/[0.03] text-zinc-400'
                    : 'border-[#4f8bff]/35 bg-[#4f8bff]/10 text-[#9cc0ff]'
                }`}
              >
                {match.is_locked ? (
                  <>
                    <Lock className="h-3 w-3" /> Partido Cerrado
                  </>
                ) : (
                  <>
                    <Unlock className="h-3 w-3" /> Estadísticas Abiertas
                  </>
                )}
              </span>
            ) : (
              <span className="rounded-full border border-[#4f8bff]/40 bg-[#4f8bff]/10 px-3 py-1 text-xs text-[#9cc0ff]">
                {match.status === 'live' ? 'En Vivo' : 'Programado'}
              </span>
            )}
          </div>
        </div>

        {/* Score Row (Teams + VS/Score above, Countdown & Schedule below) */}
        <div className="grid items-center gap-5 md:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] md:gap-8">
          <div className="flex flex-col items-center justify-center gap-2.5 text-center md:flex-row md:justify-start md:gap-3.5 md:text-left">
            <ClubCrest size="md" />
            <div className="min-w-0">
              <p className="text-xs uppercase tracking-widest text-zinc-500">
                {match.is_home ? 'Local' : 'Visitante'}
              </p>
              <h1 className="mt-0.5 truncate text-xl font-medium text-white sm:text-3xl">
                InterXI FC
              </h1>
              <p className="text-xs text-zinc-400">
                Formación {match.formation}
              </p>
            </div>
          </div>

          <div className="flex flex-col items-center justify-center text-center">
            {match.status === 'finished' || match.status === 'live' ? (
              <div className="font-tabular flex items-center gap-4 rounded-2xl border border-white/10 bg-[#07080b] px-6 py-2.5 sm:px-7 sm:py-3">
                <span className="text-3xl font-light text-white sm:text-5xl">
                  {match.interxi_score}
                </span>
                <span className="text-xl text-zinc-600 sm:text-2xl">:</span>
                <span className="text-3xl font-light text-zinc-300 sm:text-5xl">
                  {match.opponent_score}
                </span>
              </div>
            ) : (
              <div className="font-tabular rounded-full border border-white/15 bg-[#07080b] px-6 py-2 text-sm font-medium tracking-widest text-zinc-300 sm:py-2.5 sm:text-lg">
                VS
              </div>
            )}
          </div>

          <div className="flex flex-col-reverse items-center justify-center gap-2.5 text-center md:flex-row md:justify-end md:gap-3.5 md:text-right">
            <div className="min-w-0">
              <p className="text-xs uppercase tracking-widest text-zinc-500">
                {match.is_home ? 'Visitante' : 'Local'}
              </p>
              <h2 className="mt-0.5 truncate text-xl font-medium text-white sm:text-3xl">
                {match.opponent_name}
              </h2>
            </div>
            <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-full border border-white/15 bg-[#07080b] text-sm font-medium text-zinc-300 sm:h-16 sm:w-16">
              {match.opponent_logo_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={match.opponent_logo_url}
                  alt={match.opponent_name}
                  className="h-full w-full object-cover"
                />
              ) : (
                match.opponent_short ||
                match.opponent_name.slice(0, 3).toUpperCase()
              )}
            </div>
          </div>
        </div>

        <div className="mt-6 flex justify-center border-t border-white/[0.06] pt-5">
          <CountdownClock
            scheduledAt={match.scheduled_at}
            status={match.status}
            centered
          />
        </div>

        {match.summary && (
          <p className="mt-6 rounded-xl border border-white/[0.07] bg-[#07080b]/80 p-4 text-sm leading-relaxed text-zinc-300">
            {match.summary}
          </p>
        )}
      </section>

      {/* PLAYER SELF-REPORT BANNER */}
      {user && profile && (
        <div className="editorial-card p-4 sm:p-5">
          {isAdmin ? (
            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
              <div className="flex items-center gap-2.5 text-xs text-[#d4bf92] sm:text-sm">
                <ShieldCheck className="h-5 w-5 shrink-0" />
                <span>
                  <strong>Modo Admin activo:</strong> Puedes modificar las estadísticas de{' '}
                  <strong>cualquier jugador</strong> sin excepciones.
                </span>
              </div>

              <div className="flex flex-wrap gap-2">
                {stats.length > 0 && (
                  <button
                    type="button"
                    disabled={sendingDiscord}
                    onClick={() => handleDiscordNotify('match_lineup')}
                    className="pill-outline px-3.5 py-1.5 text-xs disabled:opacity-50"
                  >
                    <Send className="h-3.5 w-3.5 text-[#d4bf92]" />
                    Publicar Alineación en Discord
                  </button>
                )}
                {match.status === 'finished' && (
                  <button
                    type="button"
                    disabled={sendingDiscord}
                    onClick={() => handleDiscordNotify('match_result')}
                    className="pill-outline px-3.5 py-1.5 text-xs disabled:opacity-50"
                  >
                    <Send className="h-3.5 w-3.5 text-[#4f8bff]" />
                    Publicar Resultado en Discord
                  </button>
                )}
              </div>
            </div>
          ) : canPlayerEditSelf && myRow ? (
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <div className="flex items-start gap-3 sm:items-center">
                <div className="shrink-0 rounded-xl border border-[#4f8bff]/35 bg-[#4f8bff]/10 p-2 text-[#4f8bff]">
                  <Sparkles className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-sm font-medium text-white">
                    Fuiste convocado como {myRow.pitch_position} (
                    {myRow.lineup_role === 'starter' ? 'Titular' : 'Suplente'})
                  </p>
                  <p className="text-xs text-zinc-400">
                    Solo tú (y el Admin) pueden editar exclusivamente tu apartado de estadísticas.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => openEditor(myRow)}
                className="pill-primary w-full px-5 py-2.5 text-xs sm:w-auto"
              >
                <Edit3 className="h-3.5 w-3.5" />
                Subir / Editar mis estadísticas
              </button>
            </div>
          ) : (
            <div className="flex items-start gap-2.5 text-xs text-zinc-300 sm:items-center">
              <ShieldAlert className="h-4 w-4 shrink-0 text-[#4f8bff]" />
              <span>
                {!isApprovedPlayer
                  ? 'Tu cuenta aún está pendiente de aprobación por el Admin.'
                  : !myRow
                  ? 'No fuiste incluido en la alineación de este partido, por lo que no tienes estadísticas editables aquí.'
                  : match.status !== 'finished'
                  ? 'Podrás subir tus estadísticas personales en cuanto el Admin marque el partido como finalizado.'
                  : 'Este partido fue bloqueado por el Admin. Solo el Admin puede realizar ajustes adicionales.'}
              </span>
            </div>
          )}
        </div>
      )}

      {saveMessage && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-400/35 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-200">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-300" />
          {saveMessage}
        </div>
      )}

      {/* PITCH + TEAM STATS */}
      <div className="grid gap-6 lg:grid-cols-12 lg:gap-8">
        <div className="min-w-0 lg:col-span-5">
          <TacticalPitch
            formation={match.formation}
            stats={stats}
            selectedPlayerId={selectedPlayerId}
            onSelectPlayer={setSelectedPlayerId}
            currentUserId={user?.id}
          />
        </div>

        <div className="min-w-0 space-y-6 lg:col-span-7">
          <div className="editorial-card p-5 sm:p-6">
            <h3 className="mb-5 text-xs font-semibold uppercase tracking-[0.2em] text-zinc-400">
              Telemetría del Equipo
            </h3>

            <div className="space-y-4">
              {teamBars.map((bar) => {
                const total = bar.home + bar.away;
                const homePct = total > 0 ? (bar.home / total) * 100 : 50;
                return (
                  <div key={bar.label} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-tabular font-semibold text-white">
                        {bar.home}
                      </span>
                      <span className="text-zinc-400">{bar.label}</span>
                      <span className="font-tabular text-zinc-400">
                        {bar.away}
                      </span>
                    </div>
                    <div className="flex h-1.5 overflow-hidden rounded-full bg-white/[0.08]">
                      <div
                        className="bg-[#4f8bff] transition-all duration-500"
                        style={{ width: `${homePct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {match.highlights_video_url && (
            <div className="editorial-card p-5">
              <div className="mb-3 flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-[#4f8bff]">
                <Film className="h-4 w-4" />
                Resumen en Video
              </div>
              <video
                src={match.highlights_video_url}
                controls
                preload="metadata"
                className="w-full rounded-xl border border-white/10 bg-black"
              />
            </div>
          )}
        </div>
      </div>

      {/* INDIVIDUAL STATS: MOBILE CARD LIST (< md) + DESKTOP TABLE (md+) */}
      <section className="editorial-card overflow-hidden p-5 sm:p-6">
        <div className="mb-5">
          <h3 className="text-xl font-light text-white">
            Estadísticas Individuales de Jugadores
          </h3>
          <p className="mt-1 text-xs text-zinc-400">
            Cada jugador convocado puede subir/editar únicamente sus propias estadísticas post-partido.
          </p>
        </div>

        {stats.length === 0 ? (
          <div className="rounded-xl border border-white/[0.07] bg-[#07080b] p-8 text-center text-sm text-zinc-400">
            Alineación pendiente de confirmar. Los convocados y sus estadísticas aparecerán aquí cuando se publiquen.
          </div>
        ) : (
          <>
            {/* Mobile & Narrow Window Cards */}
            <div className="space-y-3 md:hidden">
              {stats.map((row) => {
                const editable = canEditRow(row);
                const isSelf = user?.id === row.player_id;
                const selected = selectedPlayerId === row.player_id;
                return (
                  <div
                    key={row.id}
                    onClick={() => setSelectedPlayerId(row.player_id)}
                    className={`rounded-xl border p-4 transition ${
                      selected
                        ? 'border-white/30 bg-white/[0.05]'
                        : isSelf
                        ? 'border-[#4f8bff]/40 bg-[#4f8bff]/[0.07]'
                        : 'border-white/[0.08] bg-[#07080b]/80'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <Link
                            href={`/players/${row.player_id}`}
                            onClick={(e) => e.stopPropagation()}
                            className="truncate text-sm font-medium text-white hover:text-[#4f8bff]"
                          >
                            {row.player?.gamertag || 'Jugador'}
                          </Link>
                          <span className="font-tabular text-xs text-[#4f8bff]">
                            {row.pitch_position}
                          </span>
                          {row.is_mvp && (
                            <span className="inline-flex items-center gap-0.5 rounded-full border border-[#d4bf92]/40 bg-[#d4bf92]/10 px-2 py-0.5 text-[10px] text-[#d4bf92]">
                              <Crown className="h-2.5 w-2.5" /> MVP
                            </span>
                          )}
                        </div>
                        <p className="mt-0.5 text-[11px] text-zinc-500">
                          {row.lineup_role === 'starter'
                            ? 'Titular'
                            : 'Suplente'}{' '}
                          · {row.minutes_played}&apos;
                        </p>
                      </div>

                      <div className="text-right">
                        <div className="font-tabular text-lg font-semibold text-white">
                          {row.rating ? Number(row.rating).toFixed(1) : '—'}
                        </div>
                        <div className="text-[10px] text-zinc-500">VAL</div>
                      </div>
                    </div>

                    <div className="font-tabular mt-3 grid grid-cols-4 gap-2 border-y border-white/[0.06] py-2.5 text-center text-xs">
                      <div>
                        <div className="font-semibold text-white">
                          {row.goals}
                        </div>
                        <div className="text-[10px] text-zinc-500">GOL</div>
                      </div>
                      <div>
                        <div className="font-semibold text-white">
                          {row.assists}
                        </div>
                        <div className="text-[10px] text-zinc-500">ASI</div>
                      </div>
                      <div>
                        <div className="font-semibold text-zinc-300">
                          {Number(row.pass_accuracy || 0).toFixed(0)}%
                        </div>
                        <div className="text-[10px] text-zinc-500">PASE</div>
                      </div>
                      <div>
                        <div className="font-semibold text-zinc-300">
                          {row.tackles + row.interceptions}
                        </div>
                        <div className="text-[10px] text-zinc-500">DEF</div>
                      </div>
                    </div>

                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                      {row.evidence_url ? (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setPreviewEvidence({
                              url: row.evidence_url!,
                              gamertag: row.player?.gamertag || 'Jugador',
                            });
                          }}
                          className="inline-flex items-center gap-1 rounded-full border border-white/15 px-3 py-1 text-[11px] text-zinc-200"
                        >
                          <Eye className="h-3 w-3 text-[#4f8bff]" /> Evidencia
                        </button>
                      ) : (
                        <span className="text-[11px] text-zinc-600">
                          Sin evidencia
                        </span>
                      )}

                      {editable ? (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            openEditor(row);
                          }}
                          className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[11px] font-medium ${
                            isAdmin && !isSelf
                              ? 'border border-[#d4bf92]/40 bg-[#d4bf92]/10 text-[#d4bf92]'
                              : 'bg-[#4f8bff] text-white'
                          }`}
                        >
                          <Edit3 className="h-3 w-3" />
                          {isSelf ? 'Editar mis stats' : 'Editar (Admin)'}
                        </button>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[11px] text-zinc-600">
                          <Lock className="h-3 w-3" /> Solo lectura
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Desktop Full Telemetry Table */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full min-w-[880px] text-left text-xs">
                <thead>
                  <tr className="border-b border-white/[0.07] text-[11px] uppercase tracking-wider text-zinc-400">
                    <th className="py-3.5 pr-3 font-medium">Jugador</th>
                    <th className="px-2 py-3.5 text-center font-medium">Pos</th>
                    <th className="px-2 py-3.5 text-center font-medium">Val</th>
                    <th className="px-2 py-3.5 text-center font-medium">Min</th>
                    <th className="px-2 py-3.5 text-center font-medium">G</th>
                    <th className="px-2 py-3.5 text-center font-medium">A</th>
                    <th className="px-2 py-3.5 text-center font-medium">
                      Tiros
                    </th>
                    <th className="px-2 py-3.5 text-center font-medium">
                      Pases %
                    </th>
                    <th className="px-2 py-3.5 text-center font-medium">Reg</th>
                    <th className="px-2 py-3.5 text-center font-medium">Ent</th>
                    <th className="px-2 py-3.5 text-center font-medium">Int</th>
                    <th className="px-2 py-3.5 text-center font-medium">
                      Ataj
                    </th>
                    <th className="px-2 py-3.5 text-center font-medium">
                      TA/TR
                    </th>
                    <th className="px-2 py-3.5 text-center font-medium">
                      Evid
                    </th>
                    <th className="py-3.5 pl-2 text-right font-medium">
                      Acción
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.06]">
                  {stats.map((row) => {
                    const selected = selectedPlayerId === row.player_id;
                    const editable = canEditRow(row);
                    const isSelf = user?.id === row.player_id;

                    return (
                      <tr
                        key={row.id}
                        onClick={() => setSelectedPlayerId(row.player_id)}
                        className={`cursor-pointer transition-colors ${
                          selected
                            ? 'bg-white/[0.06]'
                            : isSelf
                            ? 'bg-[#4f8bff]/[0.07] hover:bg-[#4f8bff]/[0.12]'
                            : 'hover:bg-white/[0.02]'
                        }`}
                      >
                        <td className="py-3.5 pr-3">
                          <div className="flex items-center gap-2">
                            <Link
                              href={`/players/${row.player_id}`}
                              onClick={(e) => e.stopPropagation()}
                              className="font-medium text-white transition hover:text-[#4f8bff]"
                            >
                              {row.player?.gamertag || 'Jugador'}
                            </Link>
                            {row.is_mvp && (
                              <span className="inline-flex items-center gap-0.5 rounded-full border border-[#d4bf92]/40 bg-[#d4bf92]/10 px-2 py-0.5 text-[10px] text-[#d4bf92]">
                                <Crown className="h-2.5 w-2.5" /> MVP
                              </span>
                            )}
                            {isSelf && (
                              <span className="rounded-full border border-[#4f8bff]/40 bg-[#4f8bff]/15 px-2 py-0.5 text-[10px] text-[#9cc0ff]">
                                Tú
                              </span>
                            )}
                          </div>
                          <span className="text-[11px] text-zinc-500">
                            {row.lineup_role === 'starter'
                              ? 'Titular'
                              : 'Suplente'}
                            {row.submitted_by_player ? ' · Reportado' : ''}
                          </span>
                        </td>
                        <td className="font-tabular px-2 py-3.5 text-center text-[#4f8bff]">
                          {row.pitch_position}
                        </td>
                        <td className="font-tabular px-2 py-3.5 text-center font-semibold text-white">
                          {row.rating ? Number(row.rating).toFixed(1) : '—'}
                        </td>
                        <td className="font-tabular px-2 py-3.5 text-center text-zinc-400">
                          {row.minutes_played}&apos;
                        </td>
                        <td className="font-tabular px-2 py-3.5 text-center font-medium text-white">
                          {row.goals}
                        </td>
                        <td className="font-tabular px-2 py-3.5 text-center font-medium text-zinc-200">
                          {row.assists}
                        </td>
                        <td className="font-tabular px-2 py-3.5 text-center text-zinc-400">
                          {row.shots} ({row.shots_on_target})
                        </td>
                        <td className="font-tabular px-2 py-3.5 text-center text-zinc-400">
                          {Number(row.pass_accuracy || 0).toFixed(0)}%
                        </td>
                        <td className="font-tabular px-2 py-3.5 text-center text-zinc-400">
                          {row.dribbles}
                        </td>
                        <td className="font-tabular px-2 py-3.5 text-center text-zinc-400">
                          {row.tackles}
                        </td>
                        <td className="font-tabular px-2 py-3.5 text-center text-zinc-400">
                          {row.interceptions}
                        </td>
                        <td className="font-tabular px-2 py-3.5 text-center text-zinc-400">
                          {row.saves}
                        </td>
                        <td className="font-tabular px-2 py-3.5 text-center">
                          <span className="text-[#d4bf92]">
                            {row.yellow_cards}
                          </span>
                          <span className="text-zinc-600">/</span>
                          <span className="text-rose-400">{row.red_cards}</span>
                        </td>
                        <td className="px-2 py-3.5 text-center">
                          {row.evidence_url ? (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setPreviewEvidence({
                                  url: row.evidence_url!,
                                  gamertag: row.player?.gamertag || 'Jugador',
                                });
                              }}
                              className="inline-flex items-center gap-1 rounded-full border border-white/15 px-2.5 py-1 text-[11px] text-zinc-200 transition hover:border-white/40"
                            >
                              <Eye className="h-3 w-3 text-[#4f8bff]" /> Ver
                            </button>
                          ) : (
                            <span className="text-zinc-600">—</span>
                          )}
                        </td>
                        <td className="py-3.5 pl-2 text-right">
                          {editable ? (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                openEditor(row);
                              }}
                              className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[11px] font-medium transition ${
                                isAdmin && !isSelf
                                  ? 'border border-[#d4bf92]/40 bg-[#d4bf92]/10 text-[#d4bf92] hover:bg-[#d4bf92]/20'
                                  : 'bg-[#4f8bff] text-white hover:bg-[#3b7bfa]'
                              }`}
                            >
                              <Edit3 className="h-3 w-3" />
                              {isSelf ? 'Editar mis stats' : 'Editar (Admin)'}
                            </button>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-[11px] text-zinc-600">
                              <Lock className="h-3 w-3" /> Solo titular / Admin
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}
      </section>

      {/* EDIT PLAYER STATS MODAL */}
      {editingRow && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3 backdrop-blur-sm sm:p-4">
          <div className="editorial-card max-h-[92dvh] w-full max-w-2xl overflow-y-auto p-5 sm:p-6">
            <div className="mb-5 flex items-center justify-between border-b border-white/[0.08] pb-3">
              <div className="min-w-0 pr-3">
                <p className="text-[11px] uppercase tracking-[0.2em] text-[#4f8bff]">
                  {isAdmin && user?.id !== editingRow.player_id
                    ? 'Edición Total de Admin'
                    : 'Reporte Individual Verificado'}
                </p>
                <h4 className="mt-0.5 truncate text-base font-medium text-white sm:text-lg">
                  Estadísticas de {editingRow.player?.gamertag} (
                  {editingRow.pitch_position})
                </h4>
              </div>
              <button
                type="button"
                onClick={() => setEditingRow(null)}
                className="shrink-0 rounded-full border border-white/15 p-1.5 text-zinc-400 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSaveStats} className="space-y-5">
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
                {[
                  { key: 'rating', label: 'Valoración (0-10)', step: '0.1', max: 10 },
                  { key: 'minutes_played', label: 'Minutos', step: '1', max: 130 },
                  { key: 'goals', label: 'Goles', step: '1', max: 30 },
                  { key: 'assists', label: 'Asistencias', step: '1', max: 30 },
                  { key: 'shots', label: 'Tiros totales', step: '1', max: 50 },
                  { key: 'shots_on_target', label: 'Tiros a puerta', step: '1', max: 50 },
                  { key: 'passes_completed', label: 'Pases completados', step: '1', max: 300 },
                  { key: 'passes_attempted', label: 'Pases intentados', step: '1', max: 300 },
                  { key: 'pass_accuracy', label: 'Precisión pase %', step: '0.1', max: 100 },
                  { key: 'dribbles', label: 'Regates', step: '1', max: 80 },
                  { key: 'tackles', label: 'Entradas', step: '1', max: 80 },
                  { key: 'interceptions', label: 'Intercepciones', step: '1', max: 80 },
                  { key: 'saves', label: 'Atajadas (POR)', step: '1', max: 50 },
                  { key: 'yellow_cards', label: 'Tarjetas Amarillas', step: '1', max: 2 },
                  { key: 'red_cards', label: 'Tarjetas Rojas', step: '1', max: 1 },
                ].map((field) => (
                  <label key={field.key} className="flex flex-col gap-1">
                    <span className="text-[11px] text-zinc-400">
                      {field.label}
                    </span>
                    <input
                      type="number"
                      min={0}
                      max={field.max}
                      step={field.step}
                      value={
                        formState[field.key as keyof typeof formState] as number
                      }
                      onChange={(e) =>
                        setFormState((prev) => ({
                          ...prev,
                          [field.key]: Number(e.target.value),
                        }))
                      }
                      className="luxury-input font-tabular px-3 py-2 text-sm font-medium"
                    />
                  </label>
                ))}

                <label className="col-span-2 flex items-center gap-2 self-end rounded-xl border border-[#d4bf92]/35 bg-[#d4bf92]/10 px-3 py-2.5 sm:col-span-1">
                  <input
                    type="checkbox"
                    checked={formState.is_mvp}
                    onChange={(e) =>
                      setFormState((prev) => ({
                        ...prev,
                        is_mvp: e.target.checked,
                      }))
                    }
                    className="h-4 w-4 accent-[#d4bf92]"
                  />
                  <span className="text-xs font-medium text-[#d4bf92]">
                    MVP del Partido
                  </span>
                </label>
              </div>

              <div className="space-y-2 border-t border-white/[0.08] pt-4">
                <p className="text-xs font-medium text-zinc-300">
                  Captura o Clip de Evidencia (Opcional)
                </p>
                <CloudinaryUploader
                  folder="interxi-fc/match-evidence"
                  label="Subir captura del resumen EA FC o clip"
                  currentUrl={formState.evidence_url || null}
                  onUploaded={(res) =>
                    setFormState((prev) => ({
                      ...prev,
                      evidence_url: res.url,
                      evidence_public_id: res.publicId,
                    }))
                  }
                />
              </div>

              {saveError && (
                <p className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">
                  {saveError}
                </p>
              )}

              <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end sm:gap-3">
                <button
                  type="button"
                  onClick={() => setEditingRow(null)}
                  className="pill-outline w-full px-4 py-2 text-xs sm:w-auto"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="pill-primary w-full px-6 py-2.5 text-xs disabled:opacity-60 sm:w-auto"
                >
                  <Save className="h-3.5 w-3.5" />
                  {saving ? 'Guardando...' : 'Guardar Estadísticas'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* EVIDENCE PREVIEW MODAL */}
      {previewEvidence && (
        <div
          onClick={() => setPreviewEvidence(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-3 backdrop-blur-sm sm:p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="editorial-card w-full max-w-3xl space-y-3 p-4"
          >
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium text-white">
                Evidencia de {previewEvidence.gamertag}
              </p>
              <button
                type="button"
                onClick={() => setPreviewEvidence(null)}
                className="rounded-lg p-1 text-zinc-400 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            {/\.(mp4|mov|webm|mkv)$/i.test(previewEvidence.url) ? (
              <video
                src={previewEvidence.url}
                controls
                autoPlay
                className="max-h-[75dvh] w-full rounded-xl"
              />
            ) : (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={previewEvidence.url}
                alt={`Evidencia de ${previewEvidence.gamertag}`}
                className="max-h-[75dvh] w-full rounded-xl object-contain"
              />
            )}
          </div>
        </div>
      )}

      {posterOpen && (
        <MatchdayPosterModal
          match={match}
          canSaveToGallery={Boolean(user && (isApprovedPlayer || isAdmin))}
          isAdmin={isAdmin}
          userId={user?.id}
          onClose={() => setPosterOpen(false)}
        />
      )}
    </div>
  );
}
