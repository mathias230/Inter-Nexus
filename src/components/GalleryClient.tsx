'use client';

import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Film,
  Image as ImageIcon,
  Plus,
  Trash2,
  X,
  Sparkles,
} from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { triggerRevalidate } from '@/lib/revalidate';
import type { GalleryCategory, MediaGalleryItem } from '@/types/database';
import { useAuth } from './AuthProvider';
import { CloudinaryUploader } from './CloudinaryUploader';

interface GalleryClientProps {
  initialItems: MediaGalleryItem[];
}

const CATEGORIES: { id: 'all' | GalleryCategory; label: string }[] = [
  { id: 'all', label: 'Todo' },
  { id: 'matchday', label: 'Matchday' },
  { id: 'highlights', label: 'Highlights' },
  { id: 'trophies', label: 'Trofeos' },
  { id: 'squad', label: 'Plantilla' },
  { id: 'club', label: 'Club' },
];

export function GalleryClient({ initialItems }: GalleryClientProps) {
  const router = useRouter();
  const { user, profile } = useAuth();
  const [items, setItems] = useState<MediaGalleryItem[]>(initialItems);
  const [prevInitialItems, setPrevInitialItems] = useState(initialItems);
  if (initialItems !== prevInitialItems) {
    setPrevInitialItems(initialItems);
    setItems(initialItems);
  }
  const [category, setCategory] = useState<'all' | GalleryCategory>('all');
  const [mediaFilter, setMediaFilter] = useState<'all' | 'image' | 'video'>(
    'all'
  );
  const [lightbox, setLightbox] = useState<MediaGalleryItem | null>(null);
  const [uploadModalOpen, setUploadModalOpen] = useState(false);

  const [newItem, setNewItem] = useState({
    title: '',
    caption: '',
    category: 'matchday' as GalleryCategory,
    media_type: 'image' as 'image' | 'video',
    url: '',
    thumbnail_url: '',
    public_id: '',
    featured: false,
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const canUpload = Boolean(user && profile?.status === 'approved');
  const isAdmin =
    profile?.role === 'admin' && profile?.status === 'approved';

  const filtered = useMemo(() => {
    return items.filter((item) => {
      const catOk = category === 'all' || item.category === category;
      const typeOk = mediaFilter === 'all' || item.media_type === mediaFilter;
      return catOk && typeOk;
    });
  }, [items, category, mediaFilter]);

  const handlePublish = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newItem.url || !newItem.public_id) {
      setError('Primero sube una foto o video.');
      return;
    }

    setSaving(true);
    setError(null);
    try {
      const supabase = createClient();
      const { data, error: insertErr } = await supabase
        .from('media_gallery')
        .insert({
          title: newItem.title.trim(),
          caption: newItem.caption.trim() || null,
          category: newItem.category,
          media_type: newItem.media_type,
          url: newItem.url,
          thumbnail_url: newItem.thumbnail_url || null,
          public_id: newItem.public_id,
          uploaded_by: user?.id ?? null,
          featured: isAdmin ? newItem.featured : false,
        })
        .select('*, uploader:profiles(id, gamertag, avatar_url)')
        .single();

      if (insertErr) throw new Error(insertErr.message);

      setItems((prev) => [data as MediaGalleryItem, ...prev]);
      setUploadModalOpen(false);
      setNewItem({
        title: '',
        caption: '',
        category: 'matchday',
        media_type: 'image',
        url: '',
        thumbnail_url: '',
        public_id: '',
        featured: false,
      });
      await triggerRevalidate(['/', '/gallery']);
      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Error al guardar la publicación.'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (item: MediaGalleryItem) => {
    const supabase = createClient();
    const { error: delErr } = await supabase
      .from('media_gallery')
      .delete()
      .eq('id', item.id);
    if (!delErr) {
      setItems((prev) => prev.filter((x) => x.id !== item.id));
      if (lightbox?.id === item.id) setLightbox(null);
      void triggerRevalidate(['/', '/gallery']);
    }
  };

  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-8 sm:space-y-10 sm:px-6 sm:py-10 lg:px-8">
      <div className="flex flex-col justify-between gap-4 border-b border-white/[0.07] pb-6 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs uppercase tracking-[0.24em] text-zinc-500">
            Archivo Visual · Club
          </p>
          <h1 className="mt-1 text-3xl font-light text-white sm:text-4xl">
            Galería de Fotos y Videos
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-zinc-400">
            Capturas oficiales, celebraciones de títulos y momentos destacados del club.
          </p>
        </div>

        {canUpload && (
          <button
            type="button"
            onClick={() => setUploadModalOpen(true)}
            className="pill-primary w-full px-5 py-2.5 text-xs sm:w-auto"
          >
            <Plus className="h-4 w-4" />
            Subir Foto / Video
          </button>
        )}
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {CATEGORIES.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setCategory(c.id)}
              className={
                category === c.id
                  ? 'pill-primary px-4 py-1.5 text-xs'
                  : 'pill-outline px-4 py-1.5 text-xs'
              }
            >
              {c.label}
            </button>
          ))}
        </div>

        <div className="inline-flex rounded-full border border-white/15 bg-[#0d1016] p-1 text-xs">
          {[
            { id: 'all', label: 'Todos' },
            { id: 'image', label: 'Fotos' },
            { id: 'video', label: 'Videos' },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setMediaFilter(t.id as 'all' | 'image' | 'video')}
              className={`rounded-full px-3.5 py-1 font-medium transition ${
                mediaFilter === t.id
                  ? 'bg-white text-[#07080b]'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="editorial-card p-10 text-center text-sm text-zinc-500 sm:p-12">
          No hay fotos o videos en esta categoría todavía.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((item) => {
            const canDelete = isAdmin || item.uploaded_by === user?.id;
            return (
              <div
                key={item.id}
                className="editorial-card editorial-card-hover group relative overflow-hidden"
              >
                <div
                  onClick={() => setLightbox(item)}
                  className="relative aspect-video cursor-pointer overflow-hidden bg-black"
                >
                  {item.media_type === 'video' ? (
                    <>
                      <video
                        src={item.url}
                        muted
                        playsInline
                        preload="metadata"
                        className="h-full w-full object-cover opacity-90 transition duration-300 group-hover:scale-105"
                      />
                      <span className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full border border-white/15 bg-[#07080b]/85 px-2.5 py-0.5 text-[11px] font-medium text-[#4f8bff]">
                        <Film className="h-3 w-3" /> Video
                      </span>
                    </>
                  ) : (
                    <>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={item.url}
                        alt={item.title}
                        loading="lazy"
                        className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                      />
                      <span className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full border border-white/15 bg-[#07080b]/85 px-2.5 py-0.5 text-[11px] font-medium text-zinc-200">
                        <ImageIcon className="h-3 w-3 text-[#4f8bff]" /> Foto
                      </span>
                    </>
                  )}
                </div>

                <div className="flex items-start justify-between gap-2 p-4">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] font-medium uppercase tracking-wider text-[#4f8bff]">
                        {item.category}
                      </span>
                      {item.featured && (
                        <Sparkles className="h-3 w-3 text-[#d4bf92]" />
                      )}
                    </div>
                    <h3 className="mt-0.5 truncate text-base font-medium text-white">
                      {item.title}
                    </h3>
                    {item.caption && (
                      <p className="mt-0.5 line-clamp-2 text-xs text-zinc-400">
                        {item.caption}
                      </p>
                    )}
                  </div>

                  {canDelete && (
                    <button
                      type="button"
                      onClick={() => handleDelete(item)}
                      title="Eliminar"
                      className="rounded-lg p-1.5 text-zinc-500 transition hover:bg-rose-500/15 hover:text-rose-300"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Upload Modal */}
      {uploadModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3 backdrop-blur-sm sm:p-4">
          <div className="editorial-card max-h-[92dvh] w-full max-w-lg overflow-y-auto p-5 sm:p-6">
            <div className="mb-4 flex items-center justify-between border-b border-white/[0.08] pb-3">
              <h3 className="text-base font-medium text-white">
                Publicar en Galería
              </h3>
              <button
                type="button"
                onClick={() => setUploadModalOpen(false)}
                className="text-zinc-400 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handlePublish} className="space-y-4">
              <label className="flex flex-col gap-1.5">
                <span className="text-xs text-zinc-400">Título</span>
                <input
                  type="text"
                  required
                  value={newItem.title}
                  onChange={(e) =>
                    setNewItem({ ...newItem, title: e.target.value })
                  }
                  placeholder="Ej. Golazo de última hora vs Milano Pro"
                  className="luxury-input px-3 py-2 text-sm"
                />
              </label>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <label className="flex flex-col gap-1.5">
                  <span className="text-xs text-zinc-400">Categoría</span>
                  <select
                    value={newItem.category}
                    onChange={(e) =>
                      setNewItem({
                        ...newItem,
                        category: e.target.value as GalleryCategory,
                      })
                    }
                    className="luxury-input px-3 py-2 text-sm"
                  >
                    <option value="matchday">Matchday</option>
                    <option value="highlights">Highlights</option>
                    <option value="trophies">Trofeos</option>
                    <option value="squad">Plantilla</option>
                    <option value="club">Club</option>
                  </select>
                </label>

                {isAdmin && (
                  <label className="flex items-center gap-2 self-end rounded-xl border border-[#d4bf92]/30 bg-[#d4bf92]/10 px-3 py-2">
                    <input
                      type="checkbox"
                      checked={newItem.featured}
                      onChange={(e) =>
                        setNewItem({ ...newItem, featured: e.target.checked })
                      }
                      className="h-4 w-4 accent-[#d4bf92]"
                    />
                    <span className="text-xs font-medium text-[#d4bf92]">
                      Destacar en Inicio
                    </span>
                  </label>
                )}
              </div>

              <label className="flex flex-col gap-1.5">
                <span className="text-xs text-zinc-400">
                  Descripción (Opcional)
                </span>
                <textarea
                  rows={2}
                  value={newItem.caption}
                  onChange={(e) =>
                    setNewItem({ ...newItem, caption: e.target.value })
                  }
                  className="luxury-input px-3 py-2 text-sm"
                />
              </label>

              <CloudinaryUploader
                folder="interxi-fc/gallery"
                accept="image/*,video/*"
                label="Selecciona foto o video"
                onUploaded={(res) =>
                  setNewItem((prev) => ({
                    ...prev,
                    url: res.url,
                    public_id: res.publicId,
                    media_type: res.mediaType,
                    thumbnail_url: res.thumbnailUrl || '',
                  }))
                }
              />

              {error && (
                <p className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">
                  {error}
                </p>
              )}

              <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={() => setUploadModalOpen(false)}
                  className="pill-outline w-full px-4 py-2 text-xs sm:w-auto"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="pill-primary w-full px-5 py-2 text-xs sm:w-auto"
                >
                  {saving ? 'Publicando...' : 'Publicar'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Lightbox */}
      {lightbox && (
        <div
          onClick={() => setLightbox(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-3 backdrop-blur-sm sm:p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="editorial-card w-full max-w-4xl space-y-3 p-4"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <h4 className="truncate text-lg font-medium text-white">
                  {lightbox.title}
                </h4>
                {lightbox.caption && (
                  <p className="text-xs text-zinc-400">{lightbox.caption}</p>
                )}
              </div>
              <button
                type="button"
                onClick={() => setLightbox(null)}
                className="shrink-0 text-zinc-400 hover:text-white"
              >
                <X className="h-6 w-6" />
              </button>
            </div>
            {lightbox.media_type === 'video' ? (
              <video
                src={lightbox.url}
                controls
                autoPlay
                className="max-h-[75dvh] w-full rounded-xl bg-black"
              />
            ) : (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={lightbox.url}
                alt={lightbox.title}
                className="max-h-[75dvh] w-full rounded-xl object-contain"
              />
            )}
          </div>
        </div>
      )}
    </div>
  );
}
