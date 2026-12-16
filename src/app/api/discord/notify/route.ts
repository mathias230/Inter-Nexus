import { NextResponse } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import {
  buildLineupEmbed,
  buildMatchResultEmbed,
  buildMatchScheduledEmbed,
  type DiscordNotifyType,
} from '@/lib/discord';
import type { Match, MatchPlayerStat } from '@/types/database';

export const dynamic = 'force-dynamic';

function resolveSiteUrl(request: Request): string {
  const configured = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (configured) return configured.replace(/\/$/, '');
  const origin = request.headers.get('origin');
  if (origin) return origin.replace(/\/$/, '');
  const host = request.headers.get('host');
  if (host) {
    const proto = host.includes('localhost') ? 'http' : 'https';
    return `${proto}://${host}`;
  }
  return 'https://interxifc.vercel.app';
}

export async function POST(request: Request) {
  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return NextResponse.json({ sent: false, error: 'Servidor no disponible.' }, { status: 500 });
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ sent: false, error: 'No autorizado' }, { status: 401 });
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('role, status')
    .eq('id', user.id)
    .maybeSingle();

  if (profile?.role !== 'admin' || profile?.status !== 'approved') {
    return NextResponse.json(
      { sent: false, error: 'Solo el Admin puede enviar avisos a Discord.' },
      { status: 403 }
    );
  }

  const body = await request.json().catch(() => ({}));
  const type = body.type as DiscordNotifyType | undefined;
  const matchId = typeof body.matchId === 'string' ? body.matchId : '';
  const manual = Boolean(body.manual);

  if (!type) {
    return NextResponse.json({ sent: false, error: 'Tipo de aviso inválido.' }, { status: 400 });
  }

  const { data: integration } = await supabase
    .from('club_integrations')
    .select('*')
    .eq('id', 1)
    .maybeSingle();

  const webhookUrl =
    integration?.discord_webhook_url?.trim() ||
    process.env.DISCORD_WEBHOOK_URL?.trim() ||
    '';

  if (!webhookUrl) {
    return NextResponse.json({
      sent: false,
      skipped: true,
      reason: 'Sin Webhook de Discord configurado.',
    });
  }

  if (!manual) {
    if (type === 'match_scheduled' && integration?.notify_on_match === false) {
      return NextResponse.json({ sent: false, skipped: true });
    }
    if (type === 'match_result' && integration?.notify_on_result === false) {
      return NextResponse.json({ sent: false, skipped: true });
    }
    if (type === 'match_lineup' && integration?.notify_on_lineup === false) {
      return NextResponse.json({ sent: false, skipped: true });
    }
  }

  const siteUrl = resolveSiteUrl(request);
  let discordPayload: Record<string, unknown>;

  if (type === 'test') {
    const nowUnix = Math.floor(Date.now() / 1000);
    discordPayload = {
      username: 'InterXI FC · Milano Eternal',
      embeds: [
        {
          title: '✅ Conexión con Discord Activa · InterXI FC',
          url: siteUrl,
          color: 0x4f8bff,
          description: `El Webhook oficial de **InterXI FC** está conectado correctamente.\n\n🕒 Hora actual en tu zona: <t:${nowUnix}:F>`,
          footer: {
            text: 'Recibirás avisos de partidos, alineaciones y resultados.',
          },
          timestamp: new Date().toISOString(),
        },
      ],
    };
  } else {
    if (!matchId) {
      return NextResponse.json(
        { sent: false, error: 'Falta el ID del partido.' },
        { status: 400 }
      );
    }

    const [matchRes, statsRes] = await Promise.all([
      supabase
        .from('matches')
        .select('*, league:leagues(*)')
        .eq('id', matchId)
        .maybeSingle(),
      supabase
        .from('match_player_stats')
        .select('*, player:profiles(*)')
        .eq('match_id', matchId)
        .order('lineup_role', { ascending: true })
        .order('rating', { ascending: false, nullsFirst: false }),
    ]);

    if (!matchRes.data) {
      return NextResponse.json(
        { sent: false, error: 'Partido no encontrado.' },
        { status: 404 }
      );
    }

    const match = matchRes.data as Match;
    const stats = (statsRes.data as MatchPlayerStat[]) ?? [];

    if (type === 'match_scheduled') {
      discordPayload = buildMatchScheduledEmbed(match, siteUrl);
    } else if (type === 'match_result') {
      discordPayload = buildMatchResultEmbed(match, stats, siteUrl);
    } else {
      discordPayload = buildLineupEmbed(match, stats, siteUrl);
    }
  }

  const discordRes = await fetch(webhookUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(discordPayload),
  });

  if (!discordRes.ok) {
    const errText = await discordRes.text().catch(() => '');
    return NextResponse.json(
      {
        sent: false,
        error: `Discord rechazó el envío (${discordRes.status}). ${errText.slice(0, 120)}`,
      },
      { status: 502 }
    );
  }

  return NextResponse.json({ sent: true });
}
