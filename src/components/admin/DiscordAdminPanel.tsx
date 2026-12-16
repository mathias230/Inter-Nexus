'use client';

import { useEffect, useState } from 'react';
import {
  Bell,
  CalendarClock,
  CheckCircle2,
  Loader2,
  Save,
  Send,
  ShieldAlert,
  Trash2,
  Trophy,
  Users,
} from 'lucide-react';
import { notifyDiscord, type DiscordChannelKey } from '@/lib/discord';

interface DiscordAdminPanelProps {
  onNotify: (msg: string) => void;
}

interface ChannelConfig {
  configured: boolean;
  preview: string | null;
  envConfigured: boolean;
}

interface DiscordConfigState {
  tableReady: boolean;
  channels: {
    matches: ChannelConfig;
    results: ChannelConfig;
    lineups: ChannelConfig;
    staff: ChannelConfig;
  };
  notify_on_match: boolean;
  notify_on_result: boolean;
  notify_on_lineup: boolean;
  notify_on_staff: boolean;
}

const DEFAULT_CHANNEL: ChannelConfig = {
  configured: false,
  preview: null,
  envConfigured: false,
};

export function DiscordAdminPanel({ onNotify }: DiscordAdminPanelProps) {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [testingChannel, setTestingChannel] = useState<DiscordChannelKey | null>(
    null
  );
  const [inputs, setInputs] = useState<Record<DiscordChannelKey, string>>({
    matches: '',
    results: '',
    lineups: '',
    staff: '',
  });
  const [config, setConfig] = useState<DiscordConfigState>({
    tableReady: true,
    channels: {
      matches: DEFAULT_CHANNEL,
      results: DEFAULT_CHANNEL,
      lineups: DEFAULT_CHANNEL,
      staff: DEFAULT_CHANNEL,
    },
    notify_on_match: true,
    notify_on_result: true,
    notify_on_lineup: true,
    notify_on_staff: true,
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

  const persistConfig = async (clearTarget?: DiscordChannelKey) => {
    setSaving(true);
    try {
      const res = await fetch('/api/discord/config', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          webhook_matches_url: inputs.matches.trim() || undefined,
          webhook_results_url: inputs.results.trim() || undefined,
          webhook_lineups_url: inputs.lineups.trim() || undefined,
          webhook_staff_url: inputs.staff.trim() || undefined,
          clearMatches: clearTarget === 'matches',
          clearResults: clearTarget === 'results',
          clearLineups: clearTarget === 'lineups',
          clearStaff: clearTarget === 'staff',
          notify_on_match: config.notify_on_match,
          notify_on_result: config.notify_on_result,
          notify_on_lineup: config.notify_on_lineup,
          notify_on_staff: config.notify_on_staff,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        onNotify(`Error: ${data?.error || 'No se pudo guardar los Webhooks.'}`);
        return;
      }
      setConfig((prev) => ({ ...prev, ...data }));
      if (!clearTarget) {
        setInputs({ matches: '', results: '', lineups: '', staff: '' });
      }
      onNotify(
        clearTarget
          ? 'Canal de Discord desconectado.'
          : 'Canales de Discord guardados correctamente.'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await persistConfig();
  };

  const handleTestChannel = async (channel: DiscordChannelKey) => {
    setTestingChannel(channel);
    const result = await notifyDiscord({
      type: 'test',
      channel,
      manual: true,
    });
    setTestingChannel(null);
    if (result.sent) {
      onNotify('Mensaje de prueba enviado a ese canal de Discord.');
    } else {
      onNotify(
        `Error: ${result.error || result.reason || 'Webhook no configurado.'}`
      );
    }
  };

  const channelCards: {
    key: DiscordChannelKey;
    title: string;
    subtitle: string;
    toggleLabel: string;
    toggleKey:
      | 'notify_on_match'
      | 'notify_on_result'
      | 'notify_on_lineup'
      | 'notify_on_staff';
    accent: string;
    icon: typeof CalendarClock;
  }[] = [
    {
      key: 'matches',
      title: '1. Canal de Partidos Próximos',
      subtitle:
        'Anuncia automáticamente rival, liga, día y todas las zonas horarias al crear un partido.',
      toggleLabel: 'Avisar automáticamente al programar un partido',
      toggleKey: 'notify_on_match',
      accent: 'text-[#4f8bff]',
      icon: CalendarClock,
    },
    {
      key: 'results',
      title: '2. Canal de Resultados',
      subtitle:
        'Publica marcador final, goleadores, asistencias y MVP cuando un partido termina.',
      toggleLabel: 'Avisar automáticamente al marcar un partido como Finalizado',
      toggleKey: 'notify_on_result',
      accent: 'text-emerald-400',
      icon: Trophy,
    },
    {
      key: 'lineups',
      title: '3. Canal de Alineaciones',
      subtitle:
        'Envía titulares, suplentes, formación y dorsales desde la convocatoria del partido.',
      toggleLabel: 'Habilitar botón de publicación de alineaciones',
      toggleKey: 'notify_on_lineup',
      accent: 'text-[#d4bf92]',
      icon: Users,
    },
    {
      key: 'staff',
      title: '4. Canal de Staff / Disciplina',
      subtitle:
        'Avisa al cuerpo técnico cuando se registra una advertencia, strike o ausencia.',
      toggleLabel: 'Avisar al registrar advertencias o faltas',
      toggleKey: 'notify_on_staff',
      accent: 'text-rose-400',
      icon: ShieldAlert,
    },
  ];

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="editorial-card space-y-3 p-5 sm:p-6">
        <span className="inline-flex items-center gap-1.5 text-xs uppercase tracking-wider text-[#4f8bff]">
          <Bell className="h-4 w-4" />
          Integración Discord · 3 Canales Separados
        </span>
        <h3 className="text-lg font-medium text-white">
          Conecta un Webhook por cada canal de tu servidor
        </h3>
        <p className="text-xs leading-relaxed text-zinc-400">
          En Discord entra al canal correspondiente → <strong>Editar canal → Integraciones → Webhooks → Nuevo Webhook → Copiar URL</strong>, y pégala en su espacio abajo.
        </p>

        {!config.tableReady && (
          <div className="rounded-xl border border-[#d4bf92]/40 bg-[#d4bf92]/10 p-3.5 text-xs text-[#e8d7ae]">
            Para guardar estos Webhooks desde el panel, ejecuta primero el script{' '}
            <code className="font-mono text-white">supabase/migrations_v2.sql</code> en tu proyecto.
          </div>
        )}
      </div>

      <div className="grid gap-5 md:grid-cols-2">
        {channelCards.map((card) => {
          const Icon = card.icon;
          const info = config.channels[card.key];
          const isTesting = testingChannel === card.key;

          return (
            <div
              key={card.key}
              className="editorial-card flex flex-col justify-between gap-4 p-5"
            >
              <div className="space-y-4">
                <div className="flex items-start justify-between gap-2 border-b border-white/[0.07] pb-3">
                  <div className="flex items-center gap-2">
                    <Icon className={`h-4 w-4 shrink-0 ${card.accent}`} />
                    <h4 className="text-sm font-medium text-white">
                      {card.title}
                    </h4>
                  </div>

                  <span
                    className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                      info.configured
                        ? 'border border-emerald-400/35 bg-emerald-500/10 text-emerald-300'
                        : 'border border-white/15 bg-white/[0.03] text-zinc-500'
                    }`}
                  >
                    {info.configured && <CheckCircle2 className="h-3 w-3" />}
                    {loading
                      ? '...'
                      : info.configured
                      ? 'Conectado'
                      : 'Sin URL'}
                  </span>
                </div>

                <p className="text-xs leading-relaxed text-zinc-400">
                  {card.subtitle}
                </p>

                <label className="flex flex-col gap-1.5">
                  <span className="text-[11px] text-zinc-400">
                    URL del Webhook
                  </span>
                  <input
                    type="url"
                    value={inputs[card.key]}
                    onChange={(e) =>
                      setInputs((prev) => ({
                        ...prev,
                        [card.key]: e.target.value,
                      }))
                    }
                    placeholder={
                      info.preview
                        ? `Activo (${info.preview})`
                        : 'https://discord.com/api/webhooks/...'
                    }
                    className="luxury-input px-3 py-2 text-xs"
                  />
                  {info.preview && (
                    <span className="truncate font-mono text-[10px] text-zinc-500">
                      {info.preview}
                    </span>
                  )}
                </label>

                <label className="flex items-start gap-2 text-xs text-zinc-300">
                  <input
                    type="checkbox"
                    checked={config[card.toggleKey]}
                    onChange={(e) =>
                      setConfig((prev) => ({
                        ...prev,
                        [card.toggleKey]: e.target.checked,
                      }))
                    }
                    className="mt-0.5 h-4 w-4 shrink-0 accent-[#4f8bff]"
                  />
                  <span>{card.toggleLabel}</span>
                </label>
              </div>

              <div className="flex flex-wrap items-center gap-2 border-t border-white/[0.07] pt-3">
                <button
                  type="button"
                  disabled={!info.configured || isTesting}
                  onClick={() => handleTestChannel(card.key)}
                  className="pill-outline flex-1 px-3 py-1.5 text-xs disabled:opacity-45"
                >
                  {isTesting ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Send className={`h-3.5 w-3.5 ${card.accent}`} />
                  )}
                  Probar canal
                </button>

                {info.configured && !info.envConfigured && (
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => persistConfig(card.key)}
                    title="Desconectar este canal"
                    className="inline-flex items-center gap-1 rounded-full border border-rose-500/35 bg-rose-500/10 px-3 py-1.5 text-xs text-rose-300 transition hover:bg-rose-500/20 disabled:opacity-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={saving}
          className="pill-primary w-full px-6 py-2.5 text-xs disabled:opacity-50 sm:w-auto"
        >
          <Save className="h-3.5 w-3.5" />
          {saving ? 'Guardando...' : 'Guardar Canales de Discord'}
        </button>
      </div>
    </form>
  );
}
