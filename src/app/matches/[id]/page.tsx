import { notFound } from 'next/navigation';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { MatchDetailClient } from '@/components/MatchDetailClient';
import { SupabaseSetupNotice } from '@/components/SupabaseSetupNotice';
import type { Match, MatchPlayerStat } from '@/types/database';

export const dynamic = 'force-dynamic';

export default async function MatchDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return <SupabaseSetupNotice />;
  }

  const [matchRes, statsRes] = await Promise.all([
    supabase
      .from('matches')
      .select('*, league:leagues(*)')
      .eq('id', id)
      .maybeSingle(),
    supabase
      .from('match_player_stats')
      .select('*, player:profiles(*)')
      .eq('match_id', id)
      .order('lineup_role', { ascending: true })
      .order('rating', { ascending: false, nullsFirst: false }),
  ]);

  if (!matchRes.data) {
    notFound();
  }

  return (
    <MatchDetailClient
      initialMatch={matchRes.data as Match}
      initialStats={(statsRes.data as MatchPlayerStat[]) ?? []}
    />
  );
}
