'use client';

import { useEffect, useState, useSyncExternalStore } from 'react';
import { Clock, Globe2, Radio } from 'lucide-react';
import {
  formatLocalMatchDate,
  getClientTimeZone,
  getCountdown,
} from '@/lib/timezone';

interface CountdownClockProps {
  scheduledAt: string;
  status: string;
  compact?: boolean;
  centered?: boolean;
}

const emptySubscribe = () => () => {};

export function CountdownClock({
  scheduledAt,
  status,
  compact = false,
  centered = false,
}: CountdownClockProps) {
  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
  const [nowMs, setNowMs] = useState<number>(0);

  useEffect(() => {
    const update = () => setNowMs(Date.now());
    const initTimer = setTimeout(update, 0);
    const interval = setInterval(update, 1000);

    return () => {
      clearTimeout(initTimer);
      clearInterval(interval);
    };
  }, []);

  const timeZone = mounted ? getClientTimeZone() : 'UTC';
  const localInfo = formatLocalMatchDate(scheduledAt, timeZone);
  const effectiveNow = nowMs || new Date(scheduledAt).getTime();
  const parts = getCountdown(scheduledAt, effectiveNow);

  const pad = (n: number) => String(n).padStart(2, '0');

  if (status === 'live') {
    return (
      <div
        className={`flex flex-col gap-2 ${
          centered ? 'w-full items-center text-center' : ''
        }`}
      >
        <div
          className={`inline-flex items-center gap-2 rounded-full border border-[#4f8bff]/40 bg-[#4f8bff]/10 px-3 py-1 text-[11px] font-medium uppercase tracking-[0.16em] text-[#8cb5ff] ${
            centered ? 'self-center' : 'self-start'
          }`}
        >
          <Radio className="h-3 w-3 animate-pulse" />
          En vivo ahora
        </div>
        <div
          className={`flex items-center gap-2 text-xs text-zinc-400 ${
            centered ? 'justify-center' : ''
          }`}
        >
          <Globe2 className="h-3.5 w-3.5 shrink-0 text-zinc-500" />
          <span>{localInfo.fullLabel}</span>
        </div>
      </div>
    );
  }

  return (
    <div
      className={`flex w-full flex-col gap-3 ${
        centered ? 'items-center text-center' : ''
      }`}
    >
      {status === 'scheduled' && !parts.isExpired && (
        <div
          className={`grid w-full grid-cols-4 gap-1.5 rounded-xl border border-white/[0.07] bg-[#07080b]/90 p-2 text-center sm:gap-2 sm:p-2.5 ${
            compact ? '' : 'max-w-[380px]'
          } ${centered ? 'mx-auto' : ''}`}
        >
          {[
            { label: 'Días', value: pad(parts.days), accent: false },
            { label: 'Hrs', value: pad(parts.hours), accent: false },
            { label: 'Min', value: pad(parts.minutes), accent: false },
            { label: 'Seg', value: pad(parts.seconds), accent: true },
          ].map((item) => (
            <div key={item.label} className="px-0.5 py-1 text-center">
              <div
                className={`font-tabular text-base font-semibold tracking-tight sm:text-xl ${
                  item.accent ? 'text-[#4f8bff]' : 'text-white'
                }`}
              >
                {mounted && nowMs > 0 ? item.value : '--'}
              </div>
              <div className="text-[10px] uppercase tracking-wider text-zinc-500">
                {item.label}
              </div>
            </div>
          ))}
        </div>
      )}

      <div
        className={`flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-zinc-400 ${
          centered ? 'justify-center text-center' : ''
        }`}
      >
        <span className="inline-flex items-center gap-1.5 text-zinc-300">
          <Clock className="h-3.5 w-3.5 shrink-0 text-[#4f8bff]" />
          {localInfo.dateLabel} ·{' '}
          <strong className="font-tabular text-white">
            {localInfo.timeLabel}
          </strong>
        </span>
        <span className="font-tabular text-[11px] text-zinc-500">
          ({timeZone})
        </span>
      </div>
    </div>
  );
}
