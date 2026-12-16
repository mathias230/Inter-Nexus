'use client';

import { useRef, useState } from 'react';
import {
  UploadCloud,
  Image as ImageIcon,
  Film,
  Loader2,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import { uploadToCloudinary, type CloudinaryUploadResult } from '@/lib/cloudinary';

interface CloudinaryUploaderProps {
  folder?: string;
  accept?: string;
  label?: string;
  helperText?: string;
  currentUrl?: string | null;
  currentType?: 'image' | 'video';
  onUploaded: (result: CloudinaryUploadResult) => void;
}

export function CloudinaryUploader({
  folder = 'interxi-fc',
  accept = 'image/*,video/*',
  label = 'Subir foto o video',
  helperText = 'Compresión automática (JPG, PNG, WEBP · MP4/MOV máx. 40 MB)',
  currentUrl,
  currentType = 'image',
  onUploaded,
}: CloudinaryUploaderProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [doneUrl, setDoneUrl] = useState<string | null>(currentUrl ?? null);
  const [doneType, setDoneType] = useState<'image' | 'video'>(currentType);

  const handleFile = async (file: File) => {
    setError(null);
    setUploading(true);
    setProgress(0);
    try {
      const result = await uploadToCloudinary(file, folder, setProgress);
      setDoneUrl(result.url);
      setDoneType(result.mediaType);
      onUploaded(result);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'No se pudo completar la subida.'
      );
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="space-y-2.5">
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) handleFile(f);
        }}
      />

      <button
        type="button"
        disabled={uploading}
        onClick={() => inputRef.current?.click()}
        className="group relative flex w-full flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-white/20 bg-[#07080b]/90 px-4 py-5 text-center transition hover:border-[#4f8bff]/60 hover:bg-[#0d1016] disabled:opacity-60"
      >
        {uploading ? (
          <>
            <Loader2 className="h-6 w-6 animate-spin text-[#4f8bff]" />
            <p className="text-xs font-medium text-zinc-200">
              {progress === 0
                ? 'Optimizando archivo...'
                : `Subiendo archivo... ${progress}%`}
            </p>
            <div className="h-1 w-48 overflow-hidden rounded-full bg-white/10">
              <div
                className="h-full bg-[#4f8bff] transition-all duration-150"
                style={{ width: `${progress}%` }}
              />
            </div>
          </>
        ) : (
          <>
            <div className="flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.04] p-2.5 text-[#4f8bff] transition group-hover:scale-105">
              <UploadCloud className="h-5 w-5" />
            </div>
            <p className="text-xs font-medium text-zinc-200">{label}</p>
            <p className="flex items-center gap-2 text-[11px] text-zinc-500">
              <ImageIcon className="h-3.5 w-3.5 text-[#4f8bff]" />
              <Film className="h-3.5 w-3.5 text-[#4f8bff]" />
              {helperText}
            </p>
          </>
        )}
      </button>

      {error && (
        <div className="flex items-center gap-2 rounded-xl border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">
          <AlertCircle className="h-4 w-4 shrink-0 text-rose-400" />
          <span>{error}</span>
        </div>
      )}

      {doneUrl && !uploading && (
        <div className="overflow-hidden rounded-xl border border-white/15 bg-[#07080b] p-2.5">
          <div className="mb-1.5 flex items-center gap-1.5 text-[11px] font-medium text-emerald-300">
            <CheckCircle2 className="h-3.5 w-3.5" />
            Archivo listo
          </div>
          {doneType === 'video' ? (
            <video
              src={doneUrl}
              controls
              className="max-h-48 w-full rounded-lg object-cover"
            />
          ) : (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={doneUrl}
              alt="Archivo subido"
              className="max-h-48 w-full rounded-lg object-cover"
            />
          )}
        </div>
      )}
    </div>
  );
}
