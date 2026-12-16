'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  Award,
  Bell,
  CheckCircle2,
  History,
  Image as ImageIcon,
  ShieldAlert,
  ShieldCheck,
  Swords,
  Trophy as TrophyIcon,
  Users,
} from 'lucide-react';
import type {
  ClubHistoryItem,
  ClubSettings,
  League,
  Match,
  PlayerNote,
  Profile,
  Trophy,
} from '@/types/database';
import { triggerRevalidate } from '@/lib/revalidate';
import { useAuth } from './AuthProvider';
import { PlayersAdminPanel } from './admin/PlayersAdminPanel';
import { MatchesAdminPanel } from './admin/MatchesAdminPanel';
import { ClubContentAdminPanel } from './admin/ClubContentAdminPanel';
import { DiscordAdminPanel } from './admin/DiscordAdminPanel';

interface AdminDashboardClientProps {
  initialPlayers: Profile[];
  initialMatches: Match[];
  initialLeagues: League[];
  initialTrophies: Trophy[];
  initialHistory: ClubHistoryItem[];
  initialSettings: ClubSettings | null;
  initialNotes: PlayerNote[];
  lastMatchByPlayer: Record<string, string>;
}

type AdminTab =
  | 'matches'
  | 'players'
  | 'leagues'
  | 'trophies'
  | 'history'
  | 'discord';

export function AdminDashboardClient({
  initialPlayers,
  initialMatches,
  initialLeagues,
  initialTrophies,
  initialHistory,
  initialSettings,
  initialNotes,
  lastMatchByPlayer,
}: AdminDashboardClientProps) {
  const { user, profile, loading } = useAuth();
  const [tab, setTab] = useState<AdminTab>('matches');
  const [players, setPlayers] = useState<Profile[]>(initialPlayers);
  const [prevPlayers, setPrevPlayers] = useState(initialPlayers);
  if (initialPlayers !== prevPlayers) {
    setPrevPlayers(initialPlayers);
    setPlayers(initialPlayers);
  }

  const [matches, setMatches] = useState<Match[]>(initialMatches);
  const [prevMatches, setPrevMatches] = useState(initialMatches);
  if (initialMatches !== prevMatches) {
    setPrevMatches(initialMatches);
    setMatches(initialMatches);
  }

  const [leagues, setLeagues] = useState<League[]>(initialLeagues);
  const [prevLeagues, setPrevLeagues] = useState(initialLeagues);
  if (initialLeagues !== prevLeagues) {
    setPrevLeagues(initialLeagues);
    setLeagues(initialLeagues);
  }

  const [trophies, setTrophies] = useState<Trophy[]>(initialTrophies);
  const [prevTrophies, setPrevTrophies] = useState(initialTrophies);
  if (initialTrophies !== prevTrophies) {
    setPrevTrophies(initialTrophies);
    setTrophies(initialTrophies);
  }

  const [history, setHistory] = useState<ClubHistoryItem[]>(initialHistory);
  const [prevHistory, setPrevHistory] = useState(initialHistory);
  if (initialHistory !== prevHistory) {
    setPrevHistory(initialHistory);
    setHistory(initialHistory);
  }

  const [settings, setSettings] = useState<ClubSettings | null>(initialSettings);
  const [prevSettings, setPrevSettings] = useState(initialSettings);
  if (initialSettings !== prevSettings) {
    setPrevSettings(initialSettings);
    setSettings(initialSettings);
  }

  const [notes, setNotes] = useState<PlayerNote[]>(initialNotes);
  const [prevNotes, setPrevNotes] = useState(initialNotes);
  if (initialNotes !== prevNotes) {
    setPrevNotes(initialNotes);
    setNotes(initialNotes);
  }

  const [notice, setNotice] = useState<string | null>(null);

  if (loading) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16 text-center text-sm text-zinc-400">
        Verificando permisos de Administrador...
      </div>
    );
  }

  if (!user || profile?.role !== 'admin' || profile?.status !== 'approved') {
    return (
      <div className="mx-auto max-w-xl px-4 py-16">
        <div className="editorial-card space-y-4 p-8 text-center">
          <ShieldAlert className="mx-auto h-10 w-10 text-[#d4bf92]" />
          <h1 className="text-2xl font-light text-white">
            Acceso Exclusivo de Admin
          </h1>
          <p className="text-sm text-zinc-400">
            Solo el Administrador aprobado de InterXI FC puede entrar a este centro de mando para armar alineaciones, aprobar cuentas y modificar estadísticas sin excepciones.
          </p>
          <Link href="/" className="pill-outline px-5 py-2 text-xs">
            Volver al Inicio
          </Link>
        </div>
      </div>
    );
  }

  const approvedPlayers = players.filter((p) => p.status === 'approved');
  const pendingCount = players.filter((p) => p.status === 'pending').length;

  const notify = (msg: string) => {
    setNotice(msg);
    if (!msg.startsWith('Error') && !msg.startsWith('No se pudo') && !msg.startsWith('Ese jugador')) {
      void triggerRevalidate(['/', '/matches', '/squad', '/club', '/gallery']);
    }
    setTimeout(() => setNotice(null), 4000);
  };

  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-white/[0.07] pb-6">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs uppercase tracking-[0.22em] text-[#d4bf92]">
            <ShieldCheck className="h-4 w-4" />
            Centro de Mando · Control Total
          </span>
          <h1 className="mt-1 text-3xl font-light text-white">
            Panel Admin InterXI FC
          </h1>
        </div>

        <Link href="/gallery" className="pill-outline px-4 py-2 text-xs">
          <ImageIcon className="h-3.5 w-3.5 text-[#4f8bff]" /> Ir a Galería
        </Link>
      </div>

      {notice && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-400/35 bg-emerald-500/10 px-4 py-3 text-xs font-medium text-emerald-200">
          <CheckCircle2 className="h-4 w-4 text-emerald-300" />
          {notice}
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="flex flex-wrap gap-2">
        {[
          { id: 'matches', label: 'Partidos & Alineaciones', icon: Swords },
          {
            id: 'players',
            label:
              pendingCount > 0
                ? `Jugadores (${pendingCount} pend.)`
                : 'Jugadores',
            icon: Users,
          },
          { id: 'leagues', label: 'Ligas', icon: TrophyIcon },
          { id: 'trophies', label: 'Trofeos', icon: Award },
          { id: 'history', label: 'Historia & Club', icon: History },
          { id: 'discord', label: 'Discord', icon: Bell },
        ].map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id as AdminTab)}
              className={
                active
                  ? 'pill-primary px-4 py-2 text-xs'
                  : 'pill-outline px-4 py-2 text-xs'
              }
            >
              <Icon className="h-3.5 w-3.5" />
              {item.label}
            </button>
          );
        })}
      </div>

      {tab === 'matches' && (
        <MatchesAdminPanel
          matches={matches}
          setMatches={setMatches}
          leagues={leagues}
          approvedPlayers={approvedPlayers}
          currentAdminId={user.id}
          onNoteCreated={(note) => setNotes((prev) => [note, ...prev])}
          onNotify={notify}
        />
      )}

      {tab === 'players' && (
        <PlayersAdminPanel
          players={players}
          setPlayers={setPlayers}
          notes={notes}
          setNotes={setNotes}
          lastMatchByPlayer={lastMatchByPlayer}
          currentAdminId={user.id}
          onNotify={notify}
        />
      )}

      {(tab === 'leagues' || tab === 'trophies' || tab === 'history') && (
        <ClubContentAdminPanel
          section={tab}
          leagues={leagues}
          setLeagues={setLeagues}
          trophies={trophies}
          setTrophies={setTrophies}
          history={history}
          setHistory={setHistory}
          settings={settings}
          setSettings={setSettings}
          onNotify={notify}
        />
      )}

      {tab === 'discord' && <DiscordAdminPanel onNotify={notify} />}
    </div>
  );
}
