import { createServerSupabaseClient } from '@/lib/supabase/server';
import { aggregatePlayerStats } from '@/lib/stats';
import { SquadView } from '@/components/SquadView';
import { SupabaseSetupNotice } from '@/components/SupabaseSetupNotice';
import type {
  MatchPlayerStat,
  PlayerCareerAggregates,
  Profile,
} from '@/types/database';

export const dynamic = 'force-dynamic';

export default async function SquadPage() {
  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return <SupabaseSetupNotice />;
  }

  const [playersRes, statsRes] = await Promise.all([
    supabase
      .from('profiles')
      .select('*')
      .eq('status', 'approved')
      .order('is_captain', { ascending: false })
      .order('jersey_number', { ascending: true, nullsFirst: false })
      .order('gamertag', { ascending: true }),
    supabase
      .from('match_player_stats')
      .select('*, match:matches!inner(status)')
      .eq('match.status', 'finished'),
  ]);

  const players = (playersRes.data as Profile[]) ?? [];
  const allStats = (statsRes.data as MatchPlayerStat[]) ?? [];

  const grouped: Record<string, MatchPlayerStat[]> = {};
  for (const row of allStats) {
    if (!grouped[row.player_id]) grouped[row.player_id] = [];
    grouped[row.player_id].push(row);
  }

  const aggregatesByPlayer: Record<string, PlayerCareerAggregates> = {};
  for (const p of players) {
    aggregatesByPlayer[p.id] = aggregatePlayerStats(grouped[p.id] ?? []);
  }

  return (
    <SquadView
      players={players}
      aggregatesByPlayer={aggregatesByPlayer}
    />
  );
}
