import type { Match, MatchPlayerStat } from '@/types/database';

export type DiscordNotifyType =
  | 'match_scheduled'
  | 'match_result'
  | 'match_lineup'
  | 'staff_note'
  | 'test';

export type DiscordChannelKey = 'matches' | 'results' | 'lineups' | 'staff';

export interface DiscordNotifyResult {
  sent: boolean;
  skipped?: boolean;
  reason?: string;
  error?: string;
}

const TIMEZONES: { label: string; zone: string }[] = [
  { label: '🇨🇴🇵🇪🇪🇨 COL / PER / ECU', zone: 'America/Bogota' },
  { label: '🇲🇽 MEX (CDMX)', zone: 'America/Mexico_City' },
  { label: '🇻🇪🇩🇴 VEN / RD', zone: 'America/Caracas' },
  { label: '🇨🇱 CHI', zone: 'America/Santiago' },
  { label: '🇦🇷🇺🇾 ARG / URU', zone: 'America/Argentina/Buenos_Aires' },
  { label: '🇪🇸 ESP', zone: 'Europe/Madrid' },
];

function formatTimezoneSchedule(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return 'Por confirmar';

  return TIMEZONES.map(({ label, zone }) => {
    const formatted = new Intl.DateTimeFormat('es-ES', {
      timeZone: zone,
      weekday: 'short',
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).format(date);
    return `**${label}:** ${formatted}`;
  }).join('\n');
}

function getUnixSeconds(iso: string): number {
  const ms = new Date(iso).getTime();
  return Number.isNaN(ms) ? Math.floor(Date.now() / 1000) : Math.floor(ms / 1000);
}

export function buildMatchScheduledEmbed(match: Match, siteUrl: string) {
  const unix = getUnixSeconds(match.scheduled_at);
  const leagueText = match.league
    ? `${match.league.name}${match.league.season ? ` · ${match.league.season}` : ''}`
    : 'Partido Oficial';

  return {
    username: 'InterXI FC · Milano Eternal',
    embeds: [
      {
        title: `⚔️ Nuevo Partido Programado: InterXI FC vs ${match.opponent_name}`,
        url: `${siteUrl}/matches/${match.id}`,
        color: 0x4f8bff,
        description: `Se ha programado un nuevo compromiso para **InterXI FC**.\n\n🕒 **Tu hora local:** <t:${unix}:F> (<t:${unix}:R>)`,
        thumbnail: match.opponent_logo_url
          ? { url: match.opponent_logo_url }
          : undefined,
        fields: [
          {
            name: '🏆 Competición',
            value: leagueText,
            inline: true,
          },
          {
            name: '📍 Condición & Sede',
            value: `${match.is_home ? '🏠 Local' : '✈️ Visitante'} · ${
              match.venue || 'EA FC Clubes Pro'
            }`,
            inline: true,
          },
          {
            name: '📐 Formación Base',
            value: match.formation || '4-3-3',
            inline: true,
          },
          {
            name: '🌍 Horarios por Zona Horaria',
            value: formatTimezoneSchedule(match.scheduled_at),
            inline: false,
          },
        ],
        footer: {
          text: 'InterXI FC · Milano Eternal — Ficha del partido en la web',
        },
        timestamp: new Date().toISOString(),
      },
    ],
  };
}

export function buildMatchResultEmbed(
  match: Match,
  stats: MatchPlayerStat[],
  siteUrl: string
) {
  const unix = getUnixSeconds(match.scheduled_at);
  const won = match.interxi_score > match.opponent_score;
  const draw = match.interxi_score === match.opponent_score;
  const color = won ? 0x10b981 : draw ? 0xd4bf92 : 0xf43f5e;
  const badge = won ? '🏆 VICTORIA' : draw ? '🤝 EMPATE' : '📌 DERROTA';

  const leagueText = match.league
    ? `${match.league.name}${match.league.season ? ` · ${match.league.season}` : ''}`
    : 'Partido Oficial';

  const scorers = stats
    .filter((s) => s.goals > 0)
    .sort((a, b) => b.goals - a.goals)
    .map(
      (s) =>
        `• **${s.player?.gamertag || 'Jugador'}** (${s.goals} ${
          s.goals === 1 ? 'gol' : 'goles'
        })`
    );

  const assisters = stats
    .filter((s) => s.assists > 0)
    .sort((a, b) => b.assists - a.assists)
    .map(
      (s) =>
        `• **${s.player?.gamertag || 'Jugador'}** (${s.assists} ${
          s.assists === 1 ? 'asist.' : 'asist.'
        })`
    );

  const officialMvps = stats.filter((s) => s.is_mvp);
  let mvpText = 'Por definir';
  if (officialMvps.length > 0) {
    mvpText = officialMvps
      .map(
        (s) =>
          `👑 **${s.player?.gamertag || 'Jugador'}**${
            s.rating ? ` (Val. ${Number(s.rating).toFixed(1)})` : ''
          }`
      )
      .join('\n');
  } else {
    const topRated = [...stats]
      .filter((s) => typeof s.rating === 'number' && s.rating > 0)
      .sort((a, b) => Number(b.rating ?? 0) - Number(a.rating ?? 0))[0];
    if (topRated) {
      mvpText = `⭐ **${topRated.player?.gamertag || 'Jugador'}** (Val. ${Number(
        topRated.rating
      ).toFixed(1)})`;
    }
  }

  const fields = [
    {
      name: '🏆 Competición',
      value: leagueText,
      inline: true,
    },
    {
      name: '📅 Fecha',
      value: `<t:${unix}:D>`,
      inline: true,
    },
    {
      name: '👑 MVP del Partido',
      value: mvpText,
      inline: true,
    },
    {
      name: '⚽ Goleadores',
      value: scorers.length > 0 ? scorers.join('\n') : 'Sin goles registrados aún',
      inline: true,
    },
    {
      name: '🎯 Asistencias',
      value:
        assisters.length > 0
          ? assisters.join('\n')
          : 'Sin asistencias registradas aún',
      inline: true,
    },
  ];

  if (match.summary) {
    fields.push({
      name: '📝 Crónica',
      value: match.summary.slice(0, 1000),
      inline: false,
    });
  }

  return {
    username: 'InterXI FC · Resultados',
    embeds: [
      {
        title: `${badge} · InterXI FC ${match.interxi_score} - ${match.opponent_score} ${match.opponent_name}`,
        url: `${siteUrl}/matches/${match.id}`,
        color,
        thumbnail: match.opponent_logo_url
          ? { url: match.opponent_logo_url }
          : undefined,
        fields,
        footer: {
          text: 'InterXI FC · Telemetría oficial del partido',
        },
        timestamp: new Date().toISOString(),
      },
    ],
  };
}

export function buildLineupEmbed(
  match: Match,
  stats: MatchPlayerStat[],
  siteUrl: string
) {
  const unix = getUnixSeconds(match.scheduled_at);
  const leagueText = match.league
    ? `${match.league.name}${match.league.season ? ` · ${match.league.season}` : ''}`
    : 'Partido Oficial';

  const starters = stats.filter((s) => s.lineup_role === 'starter');
  const subs = stats.filter((s) => s.lineup_role === 'sub');

  const formatRow = (s: MatchPlayerStat) => {
    const dorsal = s.player?.jersey_number ? `#${s.player.jersey_number} ` : '';
    return `\`${s.pitch_position.padEnd(3, ' ')}\` ${dorsal}**${
      s.player?.gamertag || 'Jugador'
    }**`;
  };

  const fields = [
    {
      name: '🏆 Competición & Esquema',
      value: `${leagueText} · Formación **${match.formation}**`,
      inline: false,
    },
    {
      name: '🟢 Titulares (' + starters.length + ')',
      value:
        starters.length > 0
          ? starters.map(formatRow).join('\n')
          : 'Sin titulares asignados',
      inline: true,
    },
  ];

  if (subs.length > 0) {
    fields.push({
      name: '🟡 Suplentes (' + subs.length + ')',
      value: subs.map(formatRow).join('\n'),
      inline: true,
    });
  }

  fields.push({
    name: '🌍 Horarios por Zona Horaria',
    value: `🕒 <t:${unix}:F> (<t:${unix}:R>)\n${formatTimezoneSchedule(
      match.scheduled_at
    )}`,
    inline: false,
  });

  return {
    username: 'InterXI FC · Convocatoria',
    embeds: [
      {
        title: `📋 Alineación Confirmada: InterXI FC vs ${match.opponent_name}`,
        url: `${siteUrl}/matches/${match.id}`,
        color: 0xd4bf92,
        thumbnail: match.opponent_logo_url
          ? { url: match.opponent_logo_url }
          : undefined,
        fields,
        footer: {
          text: 'Al terminar el partido, cada convocado podrá registrar sus estadísticas en su ficha.',
        },
        timestamp: new Date().toISOString(),
      },
    ],
  };
}

export async function notifyDiscord(payload: {
  type: DiscordNotifyType;
  channel?: DiscordChannelKey;
  matchId?: string;
  manual?: boolean;
  staffPayload?: {
    playerGamertag: string;
    noteTypeLabel: string;
    content: string;
    visibility: 'private' | 'public';
    activeStrikes?: number;
  };
}): Promise<DiscordNotifyResult> {
  try {
    const res = await fetch('/api/discord/notify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      return {
        sent: false,
        error: data?.error || 'No se pudo enviar el aviso a Discord.',
      };
    }
    return data as DiscordNotifyResult;
  } catch {
    return {
      sent: false,
      error: 'Error de red al enviar la notificación a Discord.',
    };
  }
}
