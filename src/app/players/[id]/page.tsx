import { notFound } from 'next/navigation';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { aggregatePlayerStats } from '@/lib/stats';
import { PlayerProfileClient } from '@/components/PlayerProfileClient';
import { SupabaseSetupNotice } from '@/components/SupabaseSetupNotice';
import type { Match, MatchPlayerStat, Profile } from '@/types/database';

export const dynamic = 'force-dynamic';

export default async function PlayerProfilePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return <SupabaseSetupNotice />;
  }

  const [playerRes, statsRes] = await Promise.all([
    supabase.from('profiles').select('*').eq('id', id).maybeSingle(),
    supabase
      .from('match_player_stats')
      .select('*, match:matches(*)')
      .eq('player_id', id)
      .order('created_at', { ascending: false }),
  ]);

  if (!playerRes.data) {
    notFound();
  }

  const rawStats = (statsRes.data as (MatchPlayerStat & { match?: Match | null })[]) ?? [];
  const finishedStats = rawStats.filter((s) => s.match?.status === 'finished');
  const aggregates = aggregatePlayerStats(finishedStats);

  return (
    <PlayerProfileClient
      initialPlayer={playerRes.data as Profile}
      aggregates={aggregates}
      matchHistory={finishedStats}
    />
  );
}
