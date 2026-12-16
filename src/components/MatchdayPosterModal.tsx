'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  CheckCircle2,
  Download,
  ImagePlus,
  Loader2,
  Sparkles,
  X,
} from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { uploadToCloudinary } from '@/lib/cloudinary';
import { triggerRevalidate } from '@/lib/revalidate';
import { formatLocalMatchDate, getClientTimeZone } from '@/lib/timezone';
import type { Match } from '@/types/database';

interface MatchdayPosterModalProps {
  match: Match;
  canSaveToGallery: boolean;
  isAdmin: boolean;
  userId?: string | null;
  onClose: () => void;
}

const POSTER_ZONES = [
  { label: 'COL/PER', zone: 'America/Bogota' },
  { label: 'MEX', zone: 'America/Mexico_City' },
  { label: 'CHI', zone: 'America/Santiago' },
  { label: 'ARG', zone: 'America/Argentina/Buenos_Aires' },
  { label: 'ESP', zone: 'Europe/Madrid' },
];

function loadImageElement(src: string, crossOrigin?: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    if (crossOrigin) img.crossOrigin = crossOrigin;
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function drawFittedTeamName(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number
) {
  let fontSize = 46;
  ctx.font = `600 ${fontSize}px "Plus Jakarta Sans", Inter, system-ui, sans-serif`;
  while (ctx.measureText(text).width > maxWidth && fontSize > 26) {
    fontSize -= 2;
    ctx.font = `600 ${fontSize}px "Plus Jakarta Sans", Inter, system-ui, sans-serif`;
  }
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x, y, maxWidth);
}

function drawCircularCrest(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  img: HTMLImageElement | null,
  fallbackText: string,
  ringColor: string
) {
  ctx.save();
  // Outer glow ring
  ctx.beginPath();
  ctx.arc(cx, cy, radius + 12, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(255,255,255,0.08)';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Inner ring + dark plate
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.fillStyle = '#0b0e14';
  ctx.fill();
  ctx.strokeStyle = ringColor;
  ctx.lineWidth = 3;
  ctx.stroke();

  if (img) {
    ctx.beginPath();
    ctx.arc(cx, cy, radius - 3, 0, Math.PI * 2);
    ctx.clip();
    const scale = Math.max(
      (radius * 2) / img.width,
      (radius * 2) / img.height
    );
    const drawW = img.width * scale;
    const drawH = img.height * scale;
    ctx.drawImage(img, cx - drawW / 2, cy - drawH / 2, drawW, drawH);
  } else {
    ctx.fillStyle = '#d4d4d8';
    ctx.font = '600 42px "Plus Jakarta Sans", Inter, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(fallbackText, cx, cy);
  }
  ctx.restore();
}

export function MatchdayPosterModal({
  match,
  canSaveToGallery,
  isAdmin,
  userId,
  onClose,
}: MatchdayPosterModalProps) {
  const router = useRouter();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [rendering, setRendering] = useState(true);
  const [saving, setSaving] = useState(false);
  const [featured, setFeatured] = useState(false);
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const tz = getClientTimeZone();
  const localInfo = formatLocalMatchDate(match.scheduled_at, tz);
  const leagueName = match.league
    ? `${match.league.name}${
        match.league.season ? ` · ${match.league.season}` : ''
      }`
    : 'Competición Oficial';

  useEffect(() => {
    let cancelled = false;

    const renderPoster = async () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const W = 1600;
      const H = 900;
      canvas.width = W;
      canvas.height = H;

      const [interImg, rivalImg] = await Promise.all([
        loadImageElement('/images/interxi-crest.jpg'),
        match.opponent_logo_url
          ? loadImageElement(match.opponent_logo_url, 'anonymous')
          : Promise.resolve(null),
      ]);

      if (cancelled) return;

      // Obsidian background
      ctx.fillStyle = '#07080b';
      ctx.fillRect(0, 0, W, H);

      // Sapphire top-left & gold bottom-right atmospheric radial glows
      const blueGlow = ctx.createRadialGradient(320, 220, 20, 320, 220, 620);
      blueGlow.addColorStop(0, 'rgba(79, 139, 255, 0.22)');
      blueGlow.addColorStop(1, 'rgba(7, 8, 11, 0)');
      ctx.fillStyle = blueGlow;
      ctx.fillRect(0, 0, W, H);

      const goldGlow = ctx.createRadialGradient(1280, 680, 20, 1280, 680, 560);
      goldGlow.addColorStop(0, 'rgba(212, 191, 146, 0.14)');
      goldGlow.addColorStop(1, 'rgba(7, 8, 11, 0)');
      ctx.fillStyle = goldGlow;
      ctx.fillRect(0, 0, W, H);

      // Subtle architectural grid
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.03)';
      ctx.lineWidth = 1;
      for (let gx = 80; gx < W; gx += 80) {
        ctx.beginPath();
        ctx.moveTo(gx, 0);
        ctx.lineTo(gx, H);
        ctx.stroke();
      }
      for (let gy = 80; gy < H; gy += 80) {
        ctx.beginPath();
        ctx.moveTo(0, gy);
        ctx.lineTo(W, gy);
        ctx.stroke();
      }

      // Outer editorial frame
      drawRoundedRect(ctx, 36, 36, W - 72, H - 72, 28);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Top Header Bar
      ctx.fillStyle = '#4f8bff';
      ctx.beginPath();
      ctx.arc(96, 102, 6, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#ffffff';
      ctx.font = '600 24px "Plus Jakarta Sans", Inter, system-ui, sans-serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText('MATCHDAY  ·  INTERXI FC', 118, 102);

      // League pill on top right
      ctx.font = '500 22px "Plus Jakarta Sans", Inter, system-ui, sans-serif';
      const leagueText = leagueName.toUpperCase();
      const leagueW = Math.min(620, ctx.measureText(leagueText).width + 52);
      drawRoundedRect(ctx, W - 76 - leagueW, 76, leagueW, 52, 26);
      ctx.fillStyle = 'rgba(212, 191, 146, 0.12)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(212, 191, 146, 0.45)';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.fillStyle = '#d4bf92';
      ctx.textAlign = 'center';
      ctx.fillText(leagueText, W - 76 - leagueW / 2, 103, leagueW - 28);

      // Divider line under top bar
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(76, 152);
      ctx.lineTo(W - 76, 152);
      ctx.stroke();

      // Determine left / right teams based on is_home
      const leftTeam = match.is_home
        ? {
            name: 'InterXI FC',
            role: 'LOCAL',
            img: interImg,
            short: 'IXI',
            ring: 'rgba(79, 139, 255, 0.7)',
          }
        : {
            name: match.opponent_name,
            role: 'LOCAL',
            img: rivalImg,
            short:
              match.opponent_short ||
              match.opponent_name.slice(0, 3).toUpperCase(),
            ring: 'rgba(255, 255, 255, 0.35)',
          };

      const rightTeam = match.is_home
        ? {
            name: match.opponent_name,
            role: 'VISITANTE',
            img: rivalImg,
            short:
              match.opponent_short ||
              match.opponent_name.slice(0, 3).toUpperCase(),
            ring: 'rgba(255, 255, 255, 0.35)',
          }
        : {
            name: 'InterXI FC',
            role: 'VISITANTE',
            img: interImg,
            short: 'IXI',
            ring: 'rgba(79, 139, 255, 0.7)',
          };

      // Left Team
      drawCircularCrest(ctx, 410, 355, 112, leftTeam.img, leftTeam.short, leftTeam.ring);
      ctx.fillStyle = '#71717a';
      ctx.font = '600 18px "Plus Jakarta Sans", Inter, system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(leftTeam.role, 410, 515);
      drawFittedTeamName(ctx, leftTeam.name, 410, 565, 480);

      // Right Team
      drawCircularCrest(ctx, 1190, 355, 112, rightTeam.img, rightTeam.short, rightTeam.ring);
      ctx.fillStyle = '#71717a';
      ctx.font = '600 18px "Plus Jakarta Sans", Inter, system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(rightTeam.role, 1190, 515);
      drawFittedTeamName(ctx, rightTeam.name, 1190, 565, 480);

      // Center VS / Score badge
      const centerText =
        match.status === 'finished' || match.status === 'live'
          ? `${match.is_home ? match.interxi_score : match.opponent_score}  :  ${
              match.is_home ? match.opponent_score : match.interxi_score
            }`
          : 'VS';

      drawRoundedRect(ctx, 720, 315, 160, 80, 40);
      ctx.fillStyle = '#0d1016';
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = '#ffffff';
      ctx.font = '600 34px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(centerText, 800, 357);

      ctx.fillStyle = '#d4bf92';
      ctx.font = 'italic 500 22px Georgia, serif';
      ctx.fillText('Milano Eternal', 800, 442);

      // Bottom Schedule & Multi-timezone Strip
      drawRoundedRect(ctx, 76, 650, W - 152, 174, 22);
      ctx.fillStyle = 'rgba(13, 16, 22, 0.94)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      const matchDate = new Date(match.scheduled_at);
      const formattedDate = new Intl.DateTimeFormat('es-ES', {
        timeZone: tz,
        weekday: 'long',
        day: '2-digit',
        month: 'long',
        year: 'numeric',
      })
        .format(matchDate)
        .toUpperCase();

      ctx.fillStyle = '#ffffff';
      ctx.font = '600 28px "Plus Jakarta Sans", Inter, system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(
        `${formattedDate}  ·  ${localInfo.timeLabel} (${tz})`,
        W / 2,
        705,
        W - 220
      );

      const zoneTimes = POSTER_ZONES.map((z) => {
        const t = new Intl.DateTimeFormat('es-ES', {
          timeZone: z.zone,
          hour: '2-digit',
          minute: '2-digit',
          hour12: false,
        }).format(matchDate);
        return `${z.label} ${t}`;
      }).join('   ·   ');

      ctx.fillStyle = '#a1a1aa';
      ctx.font = '500 20px "JetBrains Mono", monospace';
      ctx.fillText(zoneTimes, W / 2, 760, W - 220);

      if (match.venue) {
        ctx.fillStyle = '#4f8bff';
        ctx.font = '500 17px "Plus Jakarta Sans", Inter, system-ui, sans-serif';
        ctx.fillText(
          `${match.venue}  ·  Formación ${match.formation}`,
          W / 2,
          798,
          W - 220
        );
      }

      setRendering(false);
    };

    void renderPoster();
    return () => {
      cancelled = true;
    };
  }, [match, leagueName, localInfo.timeLabel, tz]);

  const handleDownload = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const url = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    const slug = match.opponent_name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
    a.href = url;
    a.download = `matchday-interxi-vs-${slug || 'rival'}.png`;
    a.click();
  };

  const handleSaveToGallery = async () => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    setSaving(true);
    setError(null);
    setSavedSuccess(false);

    try {
      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve, 'image/webp', 0.9)
      );
      if (!blob) throw new Error('No se pudo generar la imagen.');

      const file = new File([blob], `matchday-${match.id}.webp`, {
        type: 'image/webp',
      });

      const uploadRes = await uploadToCloudinary(file, 'interxi-fc/gallery');
      const supabase = createClient();

      const { error: insertErr } = await supabase.from('media_gallery').insert({
        title: `Matchday · InterXI FC vs ${match.opponent_name}`,
        caption: `${leagueName} · ${localInfo.dateLabel} · ${localInfo.timeLabel}`,
        category: 'matchday',
        media_type: 'image',
        url: uploadRes.url,
        public_id: uploadRes.publicId,
        match_id: match.id,
        uploaded_by: userId ?? null,
        featured: isAdmin ? featured : false,
      });

      if (insertErr) throw new Error(insertErr.message);

      setSavedSuccess(true);
      await triggerRevalidate(['/', '/gallery']);
      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'No se pudo guardar en la galería.'
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-3 backdrop-blur-sm sm:p-5"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="editorial-card max-h-[92dvh] w-full max-w-4xl space-y-4 overflow-y-auto p-4 sm:p-6"
      >
        <div className="flex items-center justify-between border-b border-white/[0.08] pb-3">
          <div>
            <p className="text-[11px] uppercase tracking-[0.2em] text-[#4f8bff]">
              Gráfico Oficial del Partido
            </p>
            <h3 className="text-lg font-light text-white">
              Matchday · InterXI FC vs {match.opponent_name}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-zinc-400 hover:bg-white/5 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="relative overflow-hidden rounded-xl border border-white/10 bg-[#07080b]">
          <canvas
            ref={canvasRef}
            className="block h-auto w-full"
          />
          {rendering && (
            <div className="absolute inset-0 flex items-center justify-center bg-[#07080b]/80 text-xs text-zinc-300">
              <Loader2 className="mr-2 h-4 w-4 animate-spin text-[#4f8bff]" />
              Generando diseño Matchday...
            </div>
          )}
        </div>

        {canSaveToGallery && isAdmin && (
          <label className="flex items-center gap-2 text-xs text-zinc-300">
            <input
              type="checkbox"
              checked={featured}
              onChange={(e) => setFeatured(e.target.checked)}
              className="h-4 w-4 accent-[#d4bf92]"
            />
            <Sparkles className="h-3.5 w-3.5 text-[#d4bf92]" />
            Destacar también en la portada (Inicio)
          </label>
        )}

        {error && (
          <p className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">
            {error}
          </p>
        )}

        {savedSuccess && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-400/35 bg-emerald-500/10 px-3.5 py-2.5 text-xs text-emerald-200">
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="h-4 w-4 text-emerald-300" />
              Foto Matchday guardada en la Galería.
            </span>
            <Link
              href="/gallery"
              className="font-medium text-white underline hover:text-[#4f8bff]"
            >
              Ver en Galería →
            </Link>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-white/[0.08] pt-3">
          <button
            type="button"
            disabled={rendering}
            onClick={handleDownload}
            className="pill-outline px-4 py-2 text-xs disabled:opacity-50"
          >
            <Download className="h-3.5 w-3.5 text-[#4f8bff]" />
            Descargar PNG
          </button>

          {canSaveToGallery && (
            <button
              type="button"
              disabled={rendering || saving}
              onClick={handleSaveToGallery}
              className="pill-primary px-5 py-2 text-xs disabled:opacity-50"
            >
              {saving ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <ImagePlus className="h-3.5 w-3.5" />
              )}
              {saving ? 'Guardando en Galería...' : 'Guardar en Galería'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
