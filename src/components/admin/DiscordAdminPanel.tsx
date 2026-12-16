'use client';

import { useEffect, useState } from 'react';
import {
  Bell,
  CheckCircle2,
  Loader2,
  Save,
  Send,
  Trash2,
} from 'lucide-react';
import { notifyDiscord } from '@/lib/discord';

interface DiscordAdminPanelProps {
  onNotify: (msg: string) => void;
}

interface DiscordConfigState {
  tableReady: boolean;
  configured: boolean;
  envConfigured: boolean;
  webhookPreview: string | null;
  notify_on_match: boolean;
  notify_on_result: boolean;
  notify_on_lineup: boolean;
}

export function DiscordAdminPanel({ onNotify }: DiscordAdminPanelProps) {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [webhookInput, setWebhookInput] = useState('');
  const [config, setConfig] = useState<DiscordConfigState>({
    tableReady: true,
    configured: false,
    envConfigured: false,
    webhookPreview: null,
    notify_on_match: true,
    notify_on_result: true,
    notify_on_lineup: true,
  });

  useEffect(() => {
    let cancelled = false;
    fetch('/api/discord/config', { cache: 'no-store' })
      .then(async (res) => {
        if (!res.ok || cancelled) return;
        const data = (await res.json()) as DiscordConfigState;
        if (!cancelled) setConfig(data);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const handleSave = async (e: React.FormEvent, clearWebhook = false) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch('/api/discord/config', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          discord_webhook_url: webhookInput.trim() || undefined,
          clearWebhook,
          notify_on_match: config.notify_on_match,
          notify_on_result: config.notify_on_result,
          notify_on_lineup: config.notify_on_lineup,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        onNotify(`Error: ${data?.error || 'No se pudo guardar el Webhook.'}`);
        return;
      }
      setConfig((prev) => ({ ...prev, ...data }));
      setWebhookInput('');
      onNotify(
        clearWebhook
          ? 'Webhook de Discord desconectado.'
          : 'Integración con Discord guardada.'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleTest = async () => {
    setTesting(true);
    const result = await notifyDiscord({ type: 'test', manual: true });
    setTesting(false);
    if (result.sent) {
      onNotify('Mensaje de prueba enviado a tu canal de Discord.');
    } else {
      onNotify(`Error: ${result.error || result.reason || 'Webhook no configurado.'}`);
    }
  };

  return (
    <div className="space-y-6">
      <form onSubmit={(e) => handleSave(e, false)} className="editorial-card space-y-5 p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-white/[0.07] pb-4">
          <div>
            <span className="inline-flex items-center gap-1.5 text-xs uppercase tracking-wider text-[#4f8bff]">
              <Bell className="h-4 w-4" />
              Integración Discord · Webhook
            </span>
            <h3 className="mt-1 text-lg font-medium text-white">
              Avisos Automáticos en tu Servidor
            </h3>
            <p className="mt-1 text-xs text-zinc-400">
              Conecta el Webhook de un canal de Discord para anunciar partidos con horarios multi-zona, alineaciones confirmadas y resultados con goles, asistencias y MVP.
            </p>
          </div>

          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium ${
              config.configured
                ? 'border border-emerald-400/35 bg-emerald-500/10 text-emerald-300'
                : 'border border-white/15 bg-white/[0.03] text-zinc-400'
            }`}
          >
            {config.configured && <CheckCircle2 className="h-3.5 w-3.5" />}
            {loading
              ? 'Comprobando...'
              : config.configured
              ? 'Conectado'
              : 'Sin configurar'}
          </span>
        </div>

        {!config.tableReady && (
          <div className="rounded-xl border border-[#d4bf92]/40 bg-[#d4bf92]/10 p-3.5 text-xs text-[#e8d7ae]">
            Para guardar el Webhook desde este panel, ejecuta primero el script{' '}
            <code className="font-mono text-white">supabase/migrations_v2.sql</code> en tu proyecto.
          </div>
        )}

        <div className="space-y-2 rounded-xl border border-white/[0.08] bg-[#07080b] p-4 text-xs text-zinc-400">
          <p className="font-medium text-zinc-200">Cómo obtener tu URL de Webhook en Discord:</p>
          <ol className="list-inside list-decimal space-y-1">
            <li>Abre tu servidor de Discord y ve a <strong>Editar canal</strong> en el canal de anuncios.</li>
            <li>Entra en <strong>Integraciones → Webhooks → Nuevo Webhook</strong>.</li>
            <li>Haz clic en <strong>Copiar URL del Webhook</strong> y pégala abajo.</li>
          </ol>
        </div>

        <label className="flex flex-col gap-1.5">
          <span className="text-xs text-zinc-300">
            URL del Webhook de Discord
          </span>
          <input
            type="url"
            value={webhookInput}
            onChange={(e) => setWebhookInput(e.target.value)}
            placeholder={
              config.webhookPreview
                ? `Actual: ${config.webhookPreview} (pega una nueva para reemplazar)`
                : 'https://discord.com/api/webhooks/...'
            }
            className="luxury-input px-3.5 py-2.5 text-xs"
          />
          {config.webhookPreview && (
            <span className="font-mono text-[11px] text-zinc-500">
              Webhook activo: {config.webhookPreview}
            </span>
          )}
        </label>

        <div className="space-y-2.5 border-t border-white/[0.07] pt-4">
          <p className="text-xs font-medium uppercase tracking-wider text-zinc-400">
            Eventos automáticos
          </p>

          <label className="flex items-center gap-2.5 text-xs text-zinc-200">
            <input
              type="checkbox"
              checked={config.notify_on_match}
              onChange={(e) =>
                setConfig((p) => ({ ...p, notify_on_match: e.target.checked }))
              }
              className="h-4 w-4 accent-[#4f8bff]"
            />
            Avisar automáticamente al programar un partido (rival, liga, día y todas las zonas horarias)
          </label>

          <label className="flex items-center gap-2.5 text-xs text-zinc-200">
            <input
              type="checkbox"
              checked={config.notify_on_result}
              onChange={(e) =>
                setConfig((p) => ({ ...p, notify_on_result: e.target.checked }))
              }
              className="h-4 w-4 accent-[#4f8bff]"
            />
            Avisar automáticamente al finalizar un partido (marcador, goles, asistencias y MVP)
          </label>

          <label className="flex items-center gap-2.5 text-xs text-zinc-200">
            <input
              type="checkbox"
              checked={config.notify_on_lineup}
              onChange={(e) =>
                setConfig((p) => ({ ...p, notify_on_lineup: e.target.checked }))
              }
              className="h-4 w-4 accent-[#4f8bff]"
            />
            Habilitar publicación de alineaciones en Discord desde la ficha de cada partido
          </label>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.07] pt-4">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={!config.configured || testing}
              onClick={handleTest}
              className="pill-outline px-4 py-2 text-xs disabled:opacity-50"
            >
              {testing ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Send className="h-3.5 w-3.5 text-[#4f8bff]" />
              )}
              Probar Webhook
            </button>

            {config.configured && !config.envConfigured && (
              <button
                type="button"
                disabled={saving}
                onClick={(e) => handleSave(e, true)}
                className="inline-flex items-center gap-1.5 rounded-full border border-rose-500/35 bg-rose-500/10 px-4 py-2 text-xs text-rose-300 transition hover:bg-rose-500/20 disabled:opacity-50"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Desconectar
              </button>
            )}
          </div>

          <button
            type="submit"
            disabled={saving}
            className="pill-primary px-5 py-2 text-xs disabled:opacity-50"
          >
            <Save className="h-3.5 w-3.5" />
            {saving ? 'Guardando...' : 'Guardar Integración'}
          </button>
        </div>
      </form>
    </div>
  );
}
