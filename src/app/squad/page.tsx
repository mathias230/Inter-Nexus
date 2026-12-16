import { createPublicSupabaseClient } from '@/lib/supabase/server';
import {
  aggregatePlayerStats,
  type StatRowForAggregation,
} from '@/lib/stats';
import { SquadView } from '@/components/SquadView';
import { SupabaseSetupNotice } from '@/components/SupabaseSetupNotice';
import type { PlayerCareerAggregates, Profile } from '@/types/database';

export const revalidate = 60;

export default async function SquadPage() {
  const supabase = createPublicSupabaseClient();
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
      .select(
        'player_id, rating, pass_accuracy, goals, assists, shots, dribbles, tackles, interceptions, saves, yellow_cards, red_cards, is_mvp, match:matches!inner(status)'
      )
      .eq('match.status', 'finished'),
  ]);

  const players = (playersRes.data as Profile[]) ?? [];
  const allStats = (statsRes.data as StatRowForAggregation[] | null) ?? [];

  const grouped: Record<string, StatRowForAggregation[]> = {};
  for (const row of allStats) {
    if (!row.player_id) continue;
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
