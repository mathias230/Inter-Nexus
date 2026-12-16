import { createServerSupabaseClient } from '@/lib/supabase/server';
import { AdminDashboardClient } from '@/components/AdminDashboardClient';
import { SupabaseSetupNotice } from '@/components/SupabaseSetupNotice';
import type {
  ClubHistoryItem,
  ClubSettings,
  League,
  Match,
  Profile,
  Trophy,
} from '@/types/database';

export const dynamic = 'force-dynamic';

export default async function AdminPage() {
  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return <SupabaseSetupNotice />;
  }

  const [playersRes, matchesRes, leaguesRes, trophiesRes, historyRes, settingsRes] =
    await Promise.all([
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
    ]);

  return (
    <AdminDashboardClient
      initialPlayers={(playersRes.data as Profile[]) ?? []}
      initialMatches={(matchesRes.data as Match[]) ?? []}
      initialLeagues={(leaguesRes.data as League[]) ?? []}
      initialTrophies={(trophiesRes.data as Trophy[]) ?? []}
      initialHistory={(historyRes.data as ClubHistoryItem[]) ?? []}
      initialSettings={(settingsRes.data as ClubSettings) ?? null}
    />
  );
}
