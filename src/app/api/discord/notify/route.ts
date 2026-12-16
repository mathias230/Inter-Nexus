import { NextResponse } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import {
  buildLineupEmbed,
  buildMatchResultEmbed,
  buildMatchScheduledEmbed,
  type DiscordChannelKey,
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

const CHANNEL_LABELS: Record<DiscordChannelKey, string> = {
  matches: 'Partidos Próximos',
  results: 'Resultados',
  lineups: 'Alineaciones',
  staff: 'Staff / Disciplina',
};

function resolveWebhookForTarget(
  target: DiscordChannelKey,
  integration: {
    discord_webhook_url?: string | null;
    webhook_matches_url?: string | null;
    webhook_results_url?: string | null;
    webhook_lineups_url?: string | null;
    webhook_staff_url?: string | null;
  } | null
): string {
  const legacyDb = integration?.discord_webhook_url?.trim() || '';
  const legacyEnv = process.env.DISCORD_WEBHOOK_URL?.trim() || '';

  if (target === 'matches') {
    return (
      integration?.webhook_matches_url?.trim() ||
      legacyDb ||
      process.env.DISCORD_WEBHOOK_MATCHES_URL?.trim() ||
      legacyEnv
    );
  }
  if (target === 'results') {
    return (
      integration?.webhook_results_url?.trim() ||
      legacyDb ||
      process.env.DISCORD_WEBHOOK_RESULTS_URL?.trim() ||
      legacyEnv
    );
  }
  if (target === 'staff') {
    return (
      integration?.webhook_staff_url?.trim() ||
      process.env.DISCORD_WEBHOOK_STAFF_URL?.trim() ||
      ''
    );
  }
  return (
    integration?.webhook_lineups_url?.trim() ||
    legacyDb ||
    process.env.DISCORD_WEBHOOK_LINEUPS_URL?.trim() ||
    legacyEnv
  );
}

export async function POST(request: Request) {
  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return NextResponse.json(
      { sent: false, error: 'Servidor no disponible.' },
      { status: 500 }
    );
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json(
      { sent: false, error: 'No autorizado' },
      { status: 401 }
    );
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
  const channel = (body.channel as DiscordChannelKey | undefined) ?? 'matches';
  const matchId = typeof body.matchId === 'string' ? body.matchId : '';
  const manual = Boolean(body.manual);

  if (!type) {
    return NextResponse.json(
      { sent: false, error: 'Tipo de aviso inválido.' },
      { status: 400 }
    );
  }

  const { data: integration } = await supabase
    .from('club_integrations')
    .select('*')
    .eq('id', 1)
    .maybeSingle();

  const targetChannel: DiscordChannelKey =
    type === 'match_scheduled'
      ? 'matches'
      : type === 'match_result'
      ? 'results'
      : type === 'match_lineup'
      ? 'lineups'
      : type === 'staff_note'
      ? 'staff'
      : channel;

  const webhookUrl = resolveWebhookForTarget(targetChannel, integration);

  if (!webhookUrl) {
    return NextResponse.json({
      sent: false,
      skipped: true,
      reason: `Sin Webhook configurado para el canal de ${CHANNEL_LABELS[targetChannel]}.`,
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
    if (type === 'staff_note' && integration?.notify_on_staff === false) {
      return NextResponse.json({ sent: false, skipped: true });
    }
  }

  const siteUrl = resolveSiteUrl(request);
  let discordPayload: Record<string, unknown>;

  if (type === 'staff_note') {
    const sp = body.staffPayload || {};
    discordPayload = {
      username: 'InterXI FC · Staff & Disciplina',
      embeds: [
        {
          title: `🛡️ Registro de Staff · ${sp.playerGamertag || 'Jugador'}`,
          url: `${siteUrl}/admin`,
          color: 0xf43f5e,
          fields: [
            {
              name: '📌 Tipo',
              value: String(sp.noteTypeLabel || 'Nota'),
              inline: true,
            },
            {
              name: '👁️ Visibilidad',
              value:
                sp.visibility === 'public'
                  ? 'Pública (visible al jugador)'
                  : 'Privada (solo Admins)',
              inline: true,
            },
            ...(typeof sp.activeStrikes === 'number'
              ? [
                  {
                    name: '⚠️ Strikes activos',
                    value: `${sp.activeStrikes}/3`,
                    inline: true,
                  },
                ]
              : []),
            {
              name: '📝 Detalle',
              value: String(sp.content || 'Sin detalle').slice(0, 1000),
              inline: false,
            },
          ],
          timestamp: new Date().toISOString(),
        },
      ],
    };
  } else if (type === 'test') {
    const nowUnix = Math.floor(Date.now() / 1000);
    discordPayload = {
      username: 'InterXI FC · Milano Eternal',
      embeds: [
        {
          title: `✅ Canal de ${CHANNEL_LABELS[targetChannel]} conectado`,
          url: siteUrl,
          color:
            targetChannel === 'matches'
              ? 0x4f8bff
              : targetChannel === 'results'
              ? 0x10b981
              : 0xd4bf92,
          description: `Este canal recibirá automáticamente los avisos de **${CHANNEL_LABELS[targetChannel]}** de **InterXI FC**.\n\n🕒 Hora actual: <t:${nowUnix}:F>`,
          footer: {
            text: 'InterXI FC · Prueba de Webhook',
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
