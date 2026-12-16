import { createServerSupabaseClient } from '@/lib/supabase/server';
import { GalleryClient } from '@/components/GalleryClient';
import { SupabaseSetupNotice } from '@/components/SupabaseSetupNotice';
import type { MediaGalleryItem } from '@/types/database';

export const dynamic = 'force-dynamic';

export default async function GalleryPage() {
  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return <SupabaseSetupNotice />;
  }

  const { data } = await supabase
    .from('media_gallery')
    .select('*, uploader:profiles(id, gamertag, avatar_url)')
    .order('featured', { ascending: false })
    .order('created_at', { ascending: false });

  return <GalleryClient initialItems={(data as MediaGalleryItem[]) ?? []} />;
}
