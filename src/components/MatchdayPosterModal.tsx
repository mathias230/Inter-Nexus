'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  CheckCircle2,
  Download,
  ImagePlus,
  Loader2,
  Monitor,
  RectangleVertical,
  Smartphone,
  Sparkles,
  X,
} from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { uploadToCloudinary } from '@/lib/cloudinary';
import { triggerRevalidate } from '@/lib/revalidate';
import { formatLocalMatchDate, getClientTimeZone } from '@/lib/timezone';
import type { Match } from '@/types/database';

type PosterFormat = 'landscape' | 'ig_post' | 'ig_story';

interface PosterFormatSpec {
  id: PosterFormat;
  label: string;
  ratio: string;
  width: number;
  height: number;
  icon: typeof Monitor;
}

const POSTER_FORMATS: PosterFormatSpec[] = [
  {
    id: 'landscape',
    label: 'Horizontal',
    ratio: '16:9',
    width: 1600,
    height: 900,
    icon: Monitor,
  },
  {
    id: 'ig_post',
    label: 'Post IG',
    ratio: '4:5',
    width: 1080,
    height: 1350,
    icon: RectangleVertical,
  },
  {
    id: 'ig_story',
    label: 'Historia IG',
    ratio: '9:16',
    width: 1080,
    height: 1920,
    icon: Smartphone,
  },
];

const TIMEZONE_COUNTRY_MAP: Record<string, string> = {
  'America/Bogota': 'Colombia',
  'America/Guayaquil': 'Ecuador',
  'America/Lima': 'Perú',
  'America/Mexico_City': 'México',
  'America/Monterrey': 'México',
  'America/Tijuana': 'México',
  'America/Cancun': 'México',
  'America/Argentina/Buenos_Aires': 'Argentina',
  'America/Buenos_Aires': 'Argentina',
  'America/Santiago': 'Chile',
  'America/Caracas': 'Venezuela',
  'America/Santo_Domingo': 'Rep. Dominicana',
  'America/Montevideo': 'Uruguay',
  'America/Asuncion': 'Paraguay',
  'America/La_Paz': 'Bolivia',
  'America/Panama': 'Panamá',
  'America/Costa_Rica': 'Costa Rica',
  'America/Guatemala': 'Guatemala',
  'America/El_Salvador': 'El Salvador',
  'America/Tegucigalpa': 'Honduras',
  'America/Managua': 'Nicaragua',
  'America/Havana': 'Cuba',
  'America/Puerto_Rico': 'Puerto Rico',
  'America/Sao_Paulo': 'Brasil',
  'America/New_York': 'Estados Unidos',
  'America/Chicago': 'Estados Unidos',
  'America/Denver': 'Estados Unidos',
  'America/Los_Angeles': 'Estados Unidos',
  'Europe/Madrid': 'España',
  'Atlantic/Canary': 'España',
  'Europe/London': 'Reino Unido',
  'Europe/Paris': 'Francia',
  'Europe/Rome': 'Italia',
};

function getCountryLabelFromTimeZone(tz: string): string {
  if (TIMEZONE_COUNTRY_MAP[tz]) return TIMEZONE_COUNTRY_MAP[tz];
  const lastSegment = tz.split('/').pop() || tz;
  return lastSegment.replace(/_/g, ' ');
}

interface MatchdayPosterModalProps {
  match: Match;
  canSaveToGallery: boolean;
  isAdmin: boolean;
  userId?: string | null;
  onClose: () => void;
}

function loadImageElement(
  src: string,
  crossOrigin?: string
): Promise<HTMLImageElement | null> {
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
  maxWidth: number,
  baseSize = 48
) {
  let fontSize = baseSize;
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
  ringColor: string,
  yOffsetRatio = 0
) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, radius + 12, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(255,255,255,0.08)';
  ctx.lineWidth = 2;
  ctx.stroke();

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
    const zoom = yOffsetRatio !== 0 ? 1.12 : 1;
    const scale =
      Math.max((radius * 2) / img.width, (radius * 2) / img.height) * zoom;
    const drawW = img.width * scale;
    const drawH = img.height * scale;
    const offsetY = radius * 2 * yOffsetRatio;
    ctx.drawImage(ctx ? img : img, cx - drawW / 2, cy - drawH / 2 + offsetY, drawW, drawH);
  } else {
    ctx.fillStyle = '#d4d4d8';
    ctx.font = '600 42px "Plus Jakarta Sans", Inter, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(fallbackText, cx, cy);
  }
  ctx.restore();
}

function drawBackdropAndFrame(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  margin: number
) {
  ctx.fillStyle = '#07080b';
  ctx.fillRect(0, 0, W, H);

  const blueGlow = ctx.createRadialGradient(
    W * 0.22,
    H * 0.24,
    20,
    W * 0.22,
    H * 0.24,
    Math.max(W, H) * 0.55
  );
  blueGlow.addColorStop(0, 'rgba(79, 139, 255, 0.22)');
  blueGlow.addColorStop(1, 'rgba(7, 8, 11, 0)');
  ctx.fillStyle = blueGlow;
  ctx.fillRect(0, 0, W, H);

  const goldGlow = ctx.createRadialGradient(
    W * 0.8,
    H * 0.76,
    20,
    W * 0.8,
    H * 0.76,
    Math.max(W, H) * 0.5
  );
  goldGlow.addColorStop(0, 'rgba(212, 191, 146, 0.14)');
  goldGlow.addColorStop(1, 'rgba(7, 8, 11, 0)');
  ctx.fillStyle = goldGlow;
  ctx.fillRect(0, 0, W, H);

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

  drawRoundedRect(ctx, margin, margin, W - margin * 2, H - margin * 2, 28);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
  ctx.lineWidth = 2;
  ctx.stroke();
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
  const [format, setFormat] = useState<PosterFormat>('landscape');
  const [renderedKey, setRenderedKey] = useState<string>('');
  const [saving, setSaving] = useState(false);
  const [featured, setFeatured] = useState(false);
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const tz = getClientTimeZone();
  const countryLabel = getCountryLabelFromTimeZone(tz);
  const localInfo = formatLocalMatchDate(match.scheduled_at, tz);
  const leagueName = match.league
    ? `${match.league.name}${
        match.league.season ? ` · ${match.league.season}` : ''
      }`
    : 'Competición Oficial';

  const activeSpec =
    POSTER_FORMATS.find((f) => f.id === format) ?? POSTER_FORMATS[0];

  const posterKey = `${format}-${match.id}-${match.scheduled_at}-${match.interxi_score}-${match.opponent_score}`;
  const rendering = renderedKey !== posterKey;

  useEffect(() => {
    let cancelled = false;

    const renderPoster = async () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const W = activeSpec.width;
      const H = activeSpec.height;
      canvas.width = W;
      canvas.height = H;

      const [interImg, rivalImg] = await Promise.all([
        loadImageElement('/images/interxi-crest.jpg'),
        match.opponent_logo_url
          ? loadImageElement(match.opponent_logo_url, 'anonymous')
          : Promise.resolve(null),
      ]);

      if (cancelled) return;

      const leftTeam = match.is_home
        ? {
            name: 'InterXI FC',
            role: 'LOCAL',
            img: interImg,
            short: 'IXI',
            ring: 'rgba(79, 139, 255, 0.75)',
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
            ring: 'rgba(79, 139, 255, 0.75)',
          };

      const centerText =
        match.status === 'finished' || match.status === 'live'
          ? `${match.is_home ? match.interxi_score : match.opponent_score}  :  ${
              match.is_home ? match.opponent_score : match.interxi_score
            }`
          : 'VS';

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

      const timeWithCountry = `${localInfo.timeLabel} · ${countryLabel}`;
      const margin = 36;
      drawBackdropAndFrame(ctx, W, H, margin);

      if (format === 'landscape') {
        // 16:9 HORIZONTAL (1600x900)
        ctx.fillStyle = '#4f8bff';
        ctx.beginPath();
        ctx.arc(96, 102, 6, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#ffffff';
        ctx.font = '600 24px "Plus Jakarta Sans", Inter, system-ui, sans-serif';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText('MATCHDAY  ·  INTERXI FC', 118, 102);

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

        ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(76, 152);
        ctx.lineTo(W - 76, 152);
        ctx.stroke();

        drawCircularCrest(ctx, 410, 355, 118, leftTeam.img, leftTeam.short, leftTeam.ring, match.is_home ? 0.05 : 0);
        ctx.fillStyle = '#71717a';
        ctx.font = '600 18px "Plus Jakarta Sans", Inter, system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(leftTeam.role, 410, 515);
        drawFittedTeamName(ctx, leftTeam.name, 410, 565, 480, 48);

        drawCircularCrest(ctx, 1190, 355, 118, rightTeam.img, rightTeam.short, rightTeam.ring, match.is_home ? 0 : 0.05);
        ctx.fillStyle = '#71717a';
        ctx.font = '600 18px "Plus Jakarta Sans", Inter, system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(rightTeam.role, 1190, 515);
        drawFittedTeamName(ctx, rightTeam.name, 1190, 565, 480, 48);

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

        drawRoundedRect(ctx, 76, 655, W - 152, 168, 22);
        ctx.fillStyle = 'rgba(13, 16, 22, 0.94)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
        ctx.lineWidth = 1.5;
        ctx.stroke();

        ctx.fillStyle = '#a1a1aa';
        ctx.font = '600 21px "Plus Jakarta Sans", Inter, system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(formattedDate, W / 2, 704, W - 220);

        ctx.fillStyle = '#ffffff';
        ctx.font = '600 42px "Plus Jakarta Sans", Inter, system-ui, sans-serif';
        ctx.fillText(timeWithCountry, W / 2, 762, W - 220);

        if (match.venue) {
          ctx.fillStyle = '#4f8bff';
          ctx.font = '500 18px "Plus Jakarta Sans", Inter, system-ui, sans-serif';
          ctx.fillText(match.venue, W / 2, 804, W - 220);
        }
      } else {
        // VERTICAL: 4:5 (1080x1350) OR 9:16 STORY (1080x1920)
        const isStory = format === 'ig_story';
        const topSafe = isStory ? 135 : 88;
        const bottomSafe = isStory ? H - 140 : H - 68;

        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = '#4f8bff';
        ctx.font = '600 23px "Plus Jakarta Sans", Inter, system-ui, sans-serif';
        ctx.fillText('MATCHDAY  ·  INTERXI FC', W / 2, topSafe);

        ctx.font = 'italic 500 25px Georgia, serif';
        ctx.fillStyle = '#d4bf92';
        ctx.fillText('Milano Eternal', W / 2, topSafe + 42);

        const leagueText = leagueName.toUpperCase();
        ctx.font = '500 22px "Plus Jakarta Sans", Inter, system-ui, sans-serif';
        const leagueW = Math.min(W - 160, ctx.measureText(leagueText).width + 68);
        drawRoundedRect(ctx, (W - leagueW) / 2, topSafe + 76, leagueW, 50, 25);
        ctx.fillStyle = 'rgba(212, 191, 146, 0.12)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(212, 191, 146, 0.45)';
        ctx.lineWidth = 1.5;
        ctx.stroke();

        ctx.fillStyle = '#d4bf92';
        ctx.fillText(leagueText, W / 2, topSafe + 102, leagueW - 32);

        // Compact single-timezone schedule card at bottom
        const footerH = isStory ? 210 : 176;
        const footerY = bottomSafe - footerH;
        const headerBottom = topSafe + 145;
        const stageCenterY = Math.round((headerBottom + footerY) / 2);

        // Collision-free vertical offsets around VS badge [stageCenterY - 38, stageCenterY + 38]
        const vsHalfH = 38;
        const crestRadius = isStory ? 132 : 106;
        const topNameY = stageCenterY - vsHalfH - (isStory ? 95 : 58);
        const topRoleY = topNameY - 48;
        const topCrestY = topRoleY - 32 - crestRadius;

        const botCrestY = stageCenterY + vsHalfH + (isStory ? 85 : 54) + crestRadius;
        const botRoleY = botCrestY + crestRadius + 32;
        const botNameY = botRoleY + 46;

        // Top Team (Local)
        drawCircularCrest(
          ctx,
          W / 2,
          topCrestY,
          crestRadius,
          leftTeam.img,
          leftTeam.short,
          leftTeam.ring,
          match.is_home ? 0.05 : 0
        );
        ctx.fillStyle = '#71717a';
        ctx.font = '600 18px "Plus Jakarta Sans", Inter, system-ui, sans-serif';
        ctx.fillText(leftTeam.role, W / 2, topRoleY);
        drawFittedTeamName(
          ctx,
          leftTeam.name,
          W / 2,
          topNameY,
          W - 180,
          isStory ? 54 : 46
        );

        // Center VS / Score
        drawRoundedRect(ctx, W / 2 - 90, stageCenterY - vsHalfH, 180, vsHalfH * 2, 38);
        ctx.fillStyle = '#0d1016';
        ctx.fill();
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.24)';
        ctx.lineWidth = 2;
        ctx.stroke();

        ctx.fillStyle = '#ffffff';
        ctx.font = '600 34px "JetBrains Mono", monospace';
        ctx.fillText(centerText, W / 2, stageCenterY + 2);

        // Bottom Team (Visitante)
        drawCircularCrest(
          ctx,
          W / 2,
          botCrestY,
          crestRadius,
          rightTeam.img,
          rightTeam.short,
          rightTeam.ring,
          match.is_home ? 0 : 0.05
        );
        ctx.fillStyle = '#71717a';
        ctx.font = '600 18px "Plus Jakarta Sans", Inter, system-ui, sans-serif';
        ctx.fillText(rightTeam.role, W / 2, botRoleY);
        drawFittedTeamName(
          ctx,
          rightTeam.name,
          W / 2,
          botNameY,
          W - 180,
          isStory ? 54 : 46
        );

        // Clean Footer Card (Day + Local Time & Country)
        drawRoundedRect(ctx, 76, footerY, W - 152, footerH, 24);
        ctx.fillStyle = 'rgba(13, 16, 22, 0.94)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
        ctx.lineWidth = 1.5;
        ctx.stroke();

        ctx.fillStyle = '#a1a1aa';
        ctx.font = `600 ${isStory ? 24 : 21}px "Plus Jakarta Sans", Inter, system-ui, sans-serif`;
        ctx.fillText(
          formattedDate,
          W / 2,
          footerY + (isStory ? 54 : 46),
          W - 200
        );

        ctx.fillStyle = '#ffffff';
        ctx.font = `600 ${isStory ? 52 : 44}px "Plus Jakarta Sans", Inter, system-ui, sans-serif`;
        ctx.fillText(
          timeWithCountry,
          W / 2,
          footerY + (isStory ? 116 : 100),
          W - 200
        );

        if (match.venue) {
          ctx.fillStyle = '#4f8bff';
          ctx.font = `500 ${isStory ? 20 : 18}px "Plus Jakarta Sans", Inter, system-ui, sans-serif`;
          ctx.fillText(
            match.venue,
            W / 2,
            footerY + footerH - (isStory ? 34 : 28),
            W - 200
          );
        }
      }

      setRenderedKey(posterKey);
    };

    void renderPoster();
    return () => {
      cancelled = true;
    };
  }, [activeSpec, countryLabel, format, match, leagueName, localInfo.timeLabel, posterKey, tz]);

  const handleDownload = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const url = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    const slug = match.opponent_name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
    const suffix =
      format === 'ig_story'
        ? 'historia-ig'
        : format === 'ig_post'
        ? 'post-ig'
        : 'horizontal';
    a.href = url;
    a.download = `matchday-${suffix}-interxi-vs-${slug || 'rival'}.png`;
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

      const file = new File([blob], `matchday-${format}-${match.id}.webp`, {
        type: 'image/webp',
      });

      const uploadRes = await uploadToCloudinary(file, 'interxi-fc/gallery');
      const supabase = createClient();

      const { error: insertErr } = await supabase.from('media_gallery').insert({
        title: `Matchday · InterXI FC vs ${match.opponent_name}`,
        caption: `${leagueName} · ${localInfo.dateLabel} · ${localInfo.timeLabel} (${countryLabel})`,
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
        className="editorial-card max-h-[94dvh] w-full max-w-4xl space-y-4 overflow-y-auto p-4 sm:p-6"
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

        {/* Format Selector */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex flex-wrap gap-1.5 rounded-2xl border border-white/10 bg-[#07080b] p-1">
            {POSTER_FORMATS.map((item) => {
              const Icon = item.icon;
              const active = format === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setFormat(item.id);
                    setSavedSuccess(false);
                  }}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-medium transition ${
                    active
                      ? 'bg-white text-[#07080b]'
                      : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{item.label}</span>
                  <span
                    className={`font-tabular text-[10px] ${
                      active ? 'text-zinc-600' : 'text-zinc-500'
                    }`}
                  >
                    {item.ratio}
                  </span>
                </button>
              );
            })}
          </div>

          <span className="font-tabular text-[11px] text-zinc-500">
            {activeSpec.width} × {activeSpec.height} px · Hora de {countryLabel}
          </span>
        </div>

        <div className="relative flex justify-center overflow-hidden rounded-xl border border-white/10 bg-[#07080b] p-2">
          <canvas
            ref={canvasRef}
            className="block max-h-[54dvh] w-auto max-w-full rounded-lg object-contain"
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
