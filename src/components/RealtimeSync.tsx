'use client';

import { useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { createClient, isSupabaseConfigured } from '@/lib/supabase/client';
import { useAuth } from './AuthProvider';

const REALTIME_TABLES = [
  'matches',
  'match_player_stats',
  'profiles',
  'leagues',
  'trophies',
  'club_history',
  'media_gallery',
  'club_settings',
  'player_notes',
] as const;

export function RealtimeSync() {
  const router = useRouter();
  const { user, refreshProfile } = useAuth();
  const refreshTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const userIdRef = useRef<string | null>(null);

  useEffect(() => {
    userIdRef.current = user?.id ?? null;
  }, [user?.id]);

  useEffect(() => {
    if (!isSupabaseConfigured()) return;

    const supabase = createClient();
    const channel = supabase.channel('interxi-live-updates');

    for (const table of REALTIME_TABLES) {
      channel.on(
        'postgres_changes',
        { event: '*', schema: 'public', table },
        (payload) => {
          window.dispatchEvent(
            new CustomEvent('interxi:realtime', {
              detail: {
                table,
                eventType: payload.eventType,
              },
            })
          );

          if (table === 'profiles' && userIdRef.current) {
            const newId = (payload.new as { id?: string } | null)?.id;
            const oldId = (payload.old as { id?: string } | null)?.id;
            if (newId === userIdRef.current || oldId === userIdRef.current) {
              void refreshProfile();
            }
          }

          if (refreshTimerRef.current) {
            clearTimeout(refreshTimerRef.current);
          }
          refreshTimerRef.current = setTimeout(() => {
            router.refresh();
          }, 700);
        }
      );
    }

    channel.subscribe();

    return () => {
      if (refreshTimerRef.current) {
        clearTimeout(refreshTimerRef.current);
      }
      void supabase.removeChannel(channel);
    };
  }, [router, refreshProfile]);

  return null;
}
