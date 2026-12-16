import { createServerSupabaseClient } from '@/lib/supabase/server';
import { MatchesHub } from '@/components/MatchesHub';
import { SupabaseSetupNotice } from '@/components/SupabaseSetupNotice';
import type { League, Match } from '@/types/database';

export const dynamic = 'force-dynamic';

export default async function MatchesPage() {
  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return <SupabaseSetupNotice />;
  }

  const [matchesRes, leaguesRes] = await Promise.all([
    supabase
      .from('matches')
      .select('*, league:leagues(*)')
      .order('scheduled_at', { ascending: false }),
    supabase.from('leagues').select('*').order('created_at', { ascending: false }),
  ]);

  return (
    <MatchesHub
      matches={(matchesRes.data as Match[]) ?? []}
      leagues={(leaguesRes.data as League[]) ?? []}
    />
  );
}
