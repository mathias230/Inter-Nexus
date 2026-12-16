import { createPublicSupabaseClient } from '@/lib/supabase/server';
import { GalleryClient } from '@/components/GalleryClient';
import { SupabaseSetupNotice } from '@/components/SupabaseSetupNotice';
import type { MediaGalleryItem } from '@/types/database';

export const revalidate = 60;

export default async function GalleryPage() {
  const supabase = createPublicSupabaseClient();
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
