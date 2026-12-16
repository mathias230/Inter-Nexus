import { createPublicSupabaseClient } from '@/lib/supabase/server';
import { MatchesHub } from '@/components/MatchesHub';
import { SupabaseSetupNotice } from '@/components/SupabaseSetupNotice';
import type { League, Match } from '@/types/database';

export const revalidate = 60;

export default async function MatchesPage() {
  const supabase = createPublicSupabaseClient();
  if (!supabase) {
    return <SupabaseSetupNotice />;
  }

  const [matchesRes, leaguesRes] = await Promise.all([
    supabase
      .from('matches')
      .select('*, league:leagues(id, name)')
      .order('scheduled_at', { ascending: false }),
    supabase
      .from('leagues')
      .select('id, name, season')
      .order('created_at', { ascending: false }),
  ]);

  return (
    <MatchesHub
      matches={(matchesRes.data as Match[]) ?? []}
      leagues={(leaguesRes.data as League[]) ?? []}
    />
  );
}
