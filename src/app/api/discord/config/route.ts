import { NextResponse } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

async function requireApprovedAdmin() {
  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return {
      error: NextResponse.json(
        { error: 'Servidor no disponible.' },
        { status: 500 }
      ),
    };
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return {
      error: NextResponse.json({ error: 'No autorizado' }, { status: 401 }),
    };
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('role, status')
    .eq('id', user.id)
    .maybeSingle();

  if (profile?.role !== 'admin' || profile?.status !== 'approved') {
    return {
      error: NextResponse.json(
        { error: 'Requiere permisos de Admin' },
        { status: 403 }
      ),
    };
  }

  return { supabase };
}

function maskWebhookUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  const trimmed = url.trim();
  if (trimmed.length <= 16) return 'Configurado';
  return `${trimmed.slice(0, 34)}...${trimmed.slice(-8)}`;
}

function isValidDiscordWebhookUrl(url: string): boolean {
  return /^https:\/\/(discord\.com|discordapp\.com|ptb\.discord\.com|canary\.discord\.com)\/api\/webhooks\/\d+\/[A-Za-z0-9_-]+/.test(
    url.trim()
  );
}

function buildConfigResponse(
  row: {
    discord_webhook_url?: string | null;
    webhook_matches_url?: string | null;
    webhook_results_url?: string | null;
    webhook_lineups_url?: string | null;
    webhook_staff_url?: string | null;
    notify_on_match?: boolean;
    notify_on_result?: boolean;
    notify_on_lineup?: boolean;
    notify_on_staff?: boolean;
  } | null,
  tableReady: boolean
) {
  const legacyEnv = process.env.DISCORD_WEBHOOK_URL?.trim() || '';
  const envMatches =
    process.env.DISCORD_WEBHOOK_MATCHES_URL?.trim() || legacyEnv;
  const envResults =
    process.env.DISCORD_WEBHOOK_RESULTS_URL?.trim() || legacyEnv;
  const envLineups =
    process.env.DISCORD_WEBHOOK_LINEUPS_URL?.trim() || legacyEnv;
  const envStaff = process.env.DISCORD_WEBHOOK_STAFF_URL?.trim() || '';

  const legacyDb = row?.discord_webhook_url?.trim() || '';
  const matchesUrl = row?.webhook_matches_url?.trim() || legacyDb || envMatches;
  const resultsUrl = row?.webhook_results_url?.trim() || legacyDb || envResults;
  const lineupsUrl = row?.webhook_lineups_url?.trim() || legacyDb || envLineups;
  const staffUrl = row?.webhook_staff_url?.trim() || envStaff;

  return {
    tableReady,
    channels: {
      matches: {
        configured: Boolean(matchesUrl),
        preview: maskWebhookUrl(matchesUrl),
        envConfigured: Boolean(envMatches) && !row?.webhook_matches_url,
      },
      results: {
        configured: Boolean(resultsUrl),
        preview: maskWebhookUrl(resultsUrl),
        envConfigured: Boolean(envResults) && !row?.webhook_results_url,
      },
      lineups: {
        configured: Boolean(lineupsUrl),
        preview: maskWebhookUrl(lineupsUrl),
        envConfigured: Boolean(envLineups) && !row?.webhook_lineups_url,
      },
      staff: {
        configured: Boolean(staffUrl),
        preview: maskWebhookUrl(staffUrl),
        envConfigured: Boolean(envStaff) && !row?.webhook_staff_url,
      },
    },
    notify_on_match: row?.notify_on_match ?? true,
    notify_on_result: row?.notify_on_result ?? true,
    notify_on_lineup: row?.notify_on_lineup ?? true,
    notify_on_staff: row?.notify_on_staff ?? true,
  };
}

export async function GET() {
  const auth = await requireApprovedAdmin();
  if ('error' in auth && auth.error) return auth.error;

  const { supabase } = auth;
  const { data, error } = await supabase
    .from('club_integrations')
    .select('*')
    .eq('id', 1)
    .maybeSingle();

  return NextResponse.json(buildConfigResponse(data, !error));
}

export async function PUT(request: Request) {
  const auth = await requireApprovedAdmin();
  if ('error' in auth && auth.error) return auth.error;

  const { supabase } = auth;
  const body = await request.json().catch(() => ({}));

  const urlsToValidate: { label: string; value?: string }[] = [
    { label: 'Partidos Próximos', value: body.webhook_matches_url },
    { label: 'Resultados', value: body.webhook_results_url },
    { label: 'Alineaciones', value: body.webhook_lineups_url },
    { label: 'Staff / Disciplina', value: body.webhook_staff_url },
  ];

  for (const item of urlsToValidate) {
    if (
      typeof item.value === 'string' &&
      item.value.trim().length > 0 &&
      !isValidDiscordWebhookUrl(item.value)
    ) {
      return NextResponse.json(
        {
          error: `La URL de "${item.label}" no es un Webhook válido de Discord (debe empezar por https://discord.com/api/webhooks/...).`,
        },
        { status: 400 }
      );
    }
  }

  const { data: current } = await supabase
    .from('club_integrations')
    .select(
      'webhook_matches_url, webhook_results_url, webhook_lineups_url, webhook_staff_url'
    )
    .eq('id', 1)
    .maybeSingle();

  const resolveNext = (
    incoming: unknown,
    clearFlag: unknown,
    existing: string | null | undefined
  ) => {
    if (clearFlag) return null;
    if (typeof incoming === 'string' && incoming.trim().length > 0) {
      return incoming.trim();
    }
    return existing ?? null;
  };

  const nextMatches = resolveNext(
    body.webhook_matches_url,
    body.clearMatches,
    current?.webhook_matches_url
  );
  const nextResults = resolveNext(
    body.webhook_results_url,
    body.clearResults,
    current?.webhook_results_url
  );
  const nextLineups = resolveNext(
    body.webhook_lineups_url,
    body.clearLineups,
    current?.webhook_lineups_url
  );
  const nextStaff = resolveNext(
    body.webhook_staff_url,
    body.clearStaff,
    current?.webhook_staff_url
  );

  const { data, error } = await supabase
    .from('club_integrations')
    .upsert({
      id: 1,
      webhook_matches_url: nextMatches,
      webhook_results_url: nextResults,
      webhook_lineups_url: nextLineups,
      webhook_staff_url: nextStaff,
      notify_on_match:
        typeof body.notify_on_match === 'boolean' ? body.notify_on_match : true,
      notify_on_result:
        typeof body.notify_on_result === 'boolean'
          ? body.notify_on_result
          : true,
      notify_on_lineup:
        typeof body.notify_on_lineup === 'boolean'
          ? body.notify_on_lineup
          : true,
      notify_on_staff:
        typeof body.notify_on_staff === 'boolean' ? body.notify_on_staff : true,
    })
    .select('*')
    .single();

  if (error) {
    return NextResponse.json(
      {
        error:
          'No se pudo guardar la configuración. Ejecuta primero supabase/migrations_v2.sql en el SQL Editor.',
      },
      { status: 500 }
    );
  }

  return NextResponse.json({
    saved: true,
    ...buildConfigResponse(data, true),
  });
}
