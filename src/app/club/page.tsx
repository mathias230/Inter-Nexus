import { createServerSupabaseClient } from '@/lib/supabase/server';
import { ClubShowcase } from '@/components/ClubShowcase';
import { SupabaseSetupNotice } from '@/components/SupabaseSetupNotice';
import type {
  ClubHistoryItem,
  ClubSettings,
  League,
  Trophy,
} from '@/types/database';

export const dynamic = 'force-dynamic';

export default async function ClubPage() {
  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return <SupabaseSetupNotice />;
  }

  const [settingsRes, historyRes, trophiesRes, leaguesRes] = await Promise.all([
    supabase.from('club_settings').select('*').eq('id', 1).maybeSingle(),
    supabase
      .from('club_history')
      .select('*')
      .order('sort_order', { ascending: true })
      .order('event_date', { ascending: true }),
    supabase
      .from('trophies')
      .select('*')
      .order('awarded_date', { ascending: false }),
    supabase
      .from('leagues')
      .select('*')
      .order('status', { ascending: true })
      .order('created_at', { ascending: false }),
  ]);

  return (
    <ClubShowcase
      settings={(settingsRes.data as ClubSettings) ?? null}
      history={(historyRes.data as ClubHistoryItem[]) ?? []}
      trophies={(trophiesRes.data as Trophy[]) ?? []}
      leagues={(leaguesRes.data as League[]) ?? []}
    />
  );
}
