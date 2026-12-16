import { NextResponse } from 'next/server';
import { createPublicSupabaseClient } from '@/lib/supabase/server';
import type { TakenJersey } from '@/lib/jerseys';

export const dynamic = 'force-dynamic';

export async function GET() {
  const supabase = createPublicSupabaseClient();
  if (!supabase) {
    return NextResponse.json({ taken: [] });
  }

  // Prefer SECURITY DEFINER RPC so pending profiles also reserve their dorsal
  const rpcRes = await supabase.rpc('get_taken_jerseys');
  if (!rpcRes.error && Array.isArray(rpcRes.data)) {
    return NextResponse.json({
      taken: rpcRes.data as TakenJersey[],
    });
  }

  // Fallback before migration v2 RPC is executed
  const { data } = await supabase
    .from('profiles')
    .select('id, jersey_number, gamertag')
    .not('jersey_number', 'is', null)
    .neq('status', 'rejected')
    .order('jersey_number', { ascending: true });

  const taken: TakenJersey[] = (data ?? [])
    .filter((row) => typeof row.jersey_number === 'number')
    .map((row) => ({
      jersey_number: row.jersey_number as number,
      owner_id: row.id as string,
      owner_gamertag: row.gamertag as string,
    }));

  return NextResponse.json({ taken });
}
