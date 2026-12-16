import { NextResponse } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

async function requireApprovedAdmin() {
  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return { error: NextResponse.json({ error: 'Servidor no disponible.' }, { status: 500 }) };
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: NextResponse.json({ error: 'No autorizado' }, { status: 401 }) };
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('role, status')
    .eq('id', user.id)
    .maybeSingle();

  if (profile?.role !== 'admin' || profile?.status !== 'approved') {
    return { error: NextResponse.json({ error: 'Requiere permisos de Admin' }, { status: 403 }) };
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

export async function GET() {
  const auth = await requireApprovedAdmin();
  if ('error' in auth && auth.error) return auth.error;

  const { supabase } = auth;
  const { data, error } = await supabase
    .from('club_integrations')
    .select('*')
    .eq('id', 1)
    .maybeSingle();

  const envWebhook = process.env.DISCORD_WEBHOOK_URL?.trim() || '';
  const dbWebhook = data?.discord_webhook_url?.trim() || '';
  const activeUrl = dbWebhook || envWebhook;

  return NextResponse.json({
    tableReady: !error,
    configured: Boolean(activeUrl),
    envConfigured: Boolean(envWebhook),
    webhookPreview: maskWebhookUrl(activeUrl),
    notify_on_match: data?.notify_on_match ?? true,
    notify_on_result: data?.notify_on_result ?? true,
    notify_on_lineup: data?.notify_on_lineup ?? true,
  });
}

export async function PUT(request: Request) {
  const auth = await requireApprovedAdmin();
  if ('error' in auth && auth.error) return auth.error;

  const { supabase } = auth;
  const body = await request.json().catch(() => ({}));

  const rawUrl =
    typeof body.discord_webhook_url === 'string'
      ? body.discord_webhook_url.trim()
      : undefined;
  const clearWebhook = Boolean(body.clearWebhook);

  if (rawUrl && !isValidDiscordWebhookUrl(rawUrl)) {
    return NextResponse.json(
      {
        error:
          'La URL del Webhook de Discord no es válida. Debe empezar por https://discord.com/api/webhooks/...',
      },
      { status: 400 }
    );
  }

  const { data: current } = await supabase
    .from('club_integrations')
    .select('discord_webhook_url')
    .eq('id', 1)
    .maybeSingle();

  const nextUrl = clearWebhook
    ? null
    : rawUrl !== undefined && rawUrl.length > 0
    ? rawUrl
    : current?.discord_webhook_url ?? null;

  const { data, error } = await supabase
    .from('club_integrations')
    .upsert({
      id: 1,
      discord_webhook_url: nextUrl,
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
    })
    .select('*')
    .single();

  if (error) {
    return NextResponse.json(
      {
        error:
          'No se pudo guardar la configuración. Asegúrate de haber ejecutado la migración SQL v2.',
      },
      { status: 500 }
    );
  }

  const envWebhook = process.env.DISCORD_WEBHOOK_URL?.trim() || '';
  const activeUrl = data.discord_webhook_url || envWebhook;

  return NextResponse.json({
    saved: true,
    configured: Boolean(activeUrl),
    envConfigured: Boolean(envWebhook),
    webhookPreview: maskWebhookUrl(activeUrl),
    notify_on_match: data.notify_on_match,
    notify_on_result: data.notify_on_result,
    notify_on_lineup: data.notify_on_lineup,
  });
}
