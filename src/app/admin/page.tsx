import { createServerSupabaseClient } from '@/lib/supabase/server';
import { AdminDashboardClient } from '@/components/AdminDashboardClient';
import { SupabaseSetupNotice } from '@/components/SupabaseSetupNotice';
import type {
  ClubHistoryItem,
  ClubSettings,
  League,
  Match,
  PlayerNote,
  Profile,
  Trophy,
} from '@/types/database';

export const dynamic = 'force-dynamic';

export default async function AdminPage() {
  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return <SupabaseSetupNotice />;
  }

  const [
    playersRes,
    matchesRes,
    leaguesRes,
    trophiesRes,
    historyRes,
    settingsRes,
    notesRes,
    statsRes,
  ] = await Promise.all([
    supabase
      .from('profiles')
      .select('*')
      .order('status', { ascending: false })
      .order('gamertag', { ascending: true }),
    supabase
      .from('matches')
      .select('*, league:leagues(*)')
      .order('scheduled_at', { ascending: false }),
    supabase.from('leagues').select('*').order('created_at', { ascending: false }),
    supabase
      .from('trophies')
      .select('*')
      .order('awarded_date', { ascending: false }),
    supabase
      .from('club_history')
      .select('*')
      .order('sort_order', { ascending: true }),
    supabase.from('club_settings').select('*').eq('id', 1).maybeSingle(),
    supabase
      .from('player_notes')
      .select('*, author:profiles!player_notes_author_id_fkey(id, gamertag)')
      .order('created_at', { ascending: false }),
    supabase
      .from('match_player_stats')
      .select('player_id, match:matches(scheduled_at, status)'),
  ]);

  const lastMatchByPlayer: Record<string, string> = {};
  for (const row of (statsRes.data as Array<{
    player_id: string;
    match: { scheduled_at: string; status: string } | { scheduled_at: string; status: string }[] | null;
  }>) ?? []) {
    const m = Array.isArray(row.match) ? row.match[0] : row.match;
    if (!m || m.status !== 'finished') continue;
    const prev = lastMatchByPlayer[row.player_id];
    if (!prev || new Date(m.scheduled_at).getTime() > new Date(prev).getTime()) {
      lastMatchByPlayer[row.player_id] = m.scheduled_at;
    }
  }

  return (
    <AdminDashboardClient
      initialPlayers={(playersRes.data as Profile[]) ?? []}
      initialMatches={(matchesRes.data as Match[]) ?? []}
      initialLeagues={(leaguesRes.data as League[]) ?? []}
      initialTrophies={(trophiesRes.data as Trophy[]) ?? []}
      initialHistory={(historyRes.data as ClubHistoryItem[]) ?? []}
      initialSettings={(settingsRes.data as ClubSettings) ?? null}
      initialNotes={(notesRes.data as PlayerNote[]) ?? []}
      lastMatchByPlayer={lastMatchByPlayer}
    />
  );
}
