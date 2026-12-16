import { createPublicSupabaseClient } from '@/lib/supabase/server';
import { HomeView } from '@/components/HomeView';
import { SupabaseSetupNotice } from '@/components/SupabaseSetupNotice';
import type {
  ClubSettings,
  League,
  Match,
  MediaGalleryItem,
  Trophy,
} from '@/types/database';

export const revalidate = 60;

export default async function HomePage() {
  const supabase = createPublicSupabaseClient();
  if (!supabase) {
    return <SupabaseSetupNotice />;
  }

  const [
    settingsRes,
    upcomingRes,
    finishedRes,
    leaguesRes,
    trophiesRes,
    mediaRes,
    squadCountRes,
  ] = await Promise.all([
    supabase.from('club_settings').select('*').eq('id', 1).maybeSingle(),
    supabase
      .from('matches')
      .select('*, league:leagues(id, name)')
      .in('status', ['scheduled', 'live'])
      .order('scheduled_at', { ascending: true })
      .limit(1),
    supabase
      .from('matches')
      .select('*, league:leagues(id, name)')
      .eq('status', 'finished')
      .order('scheduled_at', { ascending: false })
      .limit(4),
    supabase
      .from('leagues')
      .select('*')
      .order('status', { ascending: true })
      .order('created_at', { ascending: false }),
    supabase
      .from('trophies')
      .select('*')
      .order('awarded_date', { ascending: false }),
    supabase
      .from('media_gallery')
      .select('id, title, category, media_type, url, featured, created_at')
      .order('featured', { ascending: false })
      .order('created_at', { ascending: false })
      .limit(6),
    supabase
      .from('profiles')
      .select('id', { count: 'exact', head: true })
      .eq('status', 'approved'),
  ]);

  return (
    <HomeView
      settings={(settingsRes.data as ClubSettings) ?? null}
      nextMatch={((upcomingRes.data as Match[] | null)?.[0]) ?? null}
      recentMatches={(finishedRes.data as Match[]) ?? []}
      leagues={(leaguesRes.data as League[]) ?? []}
      trophies={(trophiesRes.data as Trophy[]) ?? []}
      featuredMedia={(mediaRes.data as MediaGalleryItem[]) ?? []}
      squadCount={squadCountRes.count ?? 0}
    />
  );
}
