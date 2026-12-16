'use client';

import { useState } from 'react';
import {
  Award,
  Check,
  Edit3,
  History,
  Plus,
  Save,
  Shield,
  Trash2,
  X,
} from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import type {
  ClubHistoryItem,
  ClubSettings,
  League,
  Trophy,
} from '@/types/database';
import { CloudinaryUploader } from '@/components/CloudinaryUploader';

interface ClubContentAdminPanelProps {
  section: 'leagues' | 'trophies' | 'history';
  leagues: League[];
  setLeagues: React.Dispatch<React.SetStateAction<League[]>>;
  trophies: Trophy[];
  setTrophies: React.Dispatch<React.SetStateAction<Trophy[]>>;
  history: ClubHistoryItem[];
  setHistory: React.Dispatch<React.SetStateAction<ClubHistoryItem[]>>;
  settings: ClubSettings | null;
  setSettings: React.Dispatch<React.SetStateAction<ClubSettings | null>>;
  onNotify: (msg: string) => void;
}

export function ClubContentAdminPanel({
  section,
  leagues,
  setLeagues,
  trophies,
  setTrophies,
  history,
  setHistory,
  settings,
  setSettings,
  onNotify,
}: ClubContentAdminPanelProps) {
  const [leagueForm, setLeagueForm] = useState({
    name: '',
    short_name: '',
    season: 'Temporada 2026',
    division: 'División Élite',
    status: 'active' as League['status'],
    current_position: 1,
    played: 0,
    won: 0,
    drawn: 0,
    lost: 0,
    points: 0,
    description: '',
  });
  const [editingLeague, setEditingLeague] = useState<League | null>(null);

  const [trophyForm, setTrophyForm] = useState({
    title: '',
    competition: '',
    season: '2026',
    awarded_date: '',
    description: '',
    tier: 'gold' as Trophy['tier'],
    image_url: '',
    image_public_id: '',
  });
  const [editingTrophy, setEditingTrophy] = useState<Trophy | null>(null);

  const [historyForm, setHistoryForm] = useState({
    era_label: '2026 · Nueva Era',
    event_date: '',
    title: '',
    description: '',
    highlight_stat: '',
    media_url: '',
    media_type: 'image' as 'image' | 'video',
    media_public_id: '',
    sort_order: history.length + 1,
  });
  const [editingHistory, setEditingHistory] = useState<ClubHistoryItem | null>(
    null
  );

  const [clubForm, setClubForm] = useState({
    tagline: settings?.tagline || 'Milano Eternal · La Serpiente Azul',
    founded_year: settings?.founded_year || 2023,
    manifesto: settings?.manifesto || '',
  });

  if (section === 'leagues') {
    const createLeague = async (e: React.FormEvent) => {
      e.preventDefault();
      const supabase = createClient();
      const { data, error } = await supabase
        .from('leagues')
        .insert({
          ...leagueForm,
          name: leagueForm.name.trim(),
          short_name: leagueForm.short_name.trim() || null,
          description: leagueForm.description.trim() || null,
        })
        .select('*')
        .single();

      if (error) return onNotify(`Error: ${error.message}`);
      setLeagues((prev) => [data as League, ...prev]);
      setLeagueForm((p) => ({
        ...p,
        name: '',
        short_name: '',
        description: '',
      }));
      onNotify('Liga añadida en Supabase.');
    };

    const updateLeague = async (e: React.FormEvent) => {
      e.preventDefault();
      if (!editingLeague) return;
      const supabase = createClient();
      const { data, error } = await supabase
        .from('leagues')
        .update({
          name: editingLeague.name.trim(),
          short_name: editingLeague.short_name?.trim() || null,
          season: editingLeague.season.trim(),
          division: editingLeague.division?.trim() || null,
          status: editingLeague.status,
          current_position: editingLeague.current_position,
          played: Number(editingLeague.played) || 0,
          won: Number(editingLeague.won) || 0,
          drawn: Number(editingLeague.drawn) || 0,
          lost: Number(editingLeague.lost) || 0,
          points: Number(editingLeague.points) || 0,
          description: editingLeague.description?.trim() || null,
        })
        .eq('id', editingLeague.id)
        .select('*')
        .single();

      if (error) return onNotify(`Error: ${error.message}`);
      setLeagues((prev) =>
        prev.map((l) => (l.id === editingLeague.id ? (data as League) : l))
      );
      setEditingLeague(null);
      onNotify('Liga actualizada en Supabase.');
    };

    const deleteLeague = async (id: string) => {
      const supabase = createClient();
      const { error } = await supabase.from('leagues').delete().eq('id', id);
      if (error) return onNotify(`Error: ${error.message}`);
      setLeagues((prev) => prev.filter((l) => l.id !== id));
      if (editingLeague?.id === id) setEditingLeague(null);
      onNotify('Liga eliminada.');
    };

    return (
      <div className="space-y-6">
        <form onSubmit={createLeague} className="editorial-card space-y-4 p-5">
          <h3 className="flex items-center gap-2 text-sm font-medium uppercase tracking-wider text-[#4f8bff]">
            <Plus className="h-4 w-4" /> Nueva Liga o Torneo
          </h3>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <input
              type="text"
              required
              placeholder="Nombre de la Liga *"
              value={leagueForm.name}
              onChange={(e) =>
                setLeagueForm({ ...leagueForm, name: e.target.value })
              }
              className="luxury-input px-3 py-2 text-xs"
            />
            <input
              type="text"
              placeholder="Temporada (ej. 2026)"
              value={leagueForm.season}
              onChange={(e) =>
                setLeagueForm({ ...leagueForm, season: e.target.value })
              }
              className="luxury-input px-3 py-2 text-xs"
            />
            <select
              value={leagueForm.status}
              onChange={(e) =>
                setLeagueForm({
                  ...leagueForm,
                  status: e.target.value as League['status'],
                })
              }
              className="luxury-input px-3 py-2 text-xs"
            >
              <option value="active">Activa</option>
              <option value="upcoming">Próxima</option>
              <option value="completed">Finalizada</option>
            </select>
            <input
              type="text"
              placeholder="División"
              value={leagueForm.division}
              onChange={(e) =>
                setLeagueForm({ ...leagueForm, division: e.target.value })
              }
              className="luxury-input px-3 py-2 text-xs"
            />
            <input
              type="number"
              placeholder="Posición (#)"
              value={leagueForm.current_position}
              onChange={(e) =>
                setLeagueForm({
                  ...leagueForm,
                  current_position: Number(e.target.value),
                })
              }
              className="luxury-input font-tabular px-3 py-2 text-xs"
            />
            <input
              type="number"
              placeholder="Puntos"
              value={leagueForm.points}
              onChange={(e) =>
                setLeagueForm({ ...leagueForm, points: Number(e.target.value) })
              }
              className="luxury-input font-tabular px-3 py-2 text-xs"
            />
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <label className="flex flex-col gap-1">
              <span className="text-[10px] uppercase tracking-wider text-zinc-500">
                Jugados (PJ)
              </span>
              <input
                type="number"
                min={0}
                value={leagueForm.played}
                onChange={(e) =>
                  setLeagueForm({ ...leagueForm, played: Number(e.target.value) })
                }
                className="luxury-input font-tabular px-3 py-1.5 text-xs"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-[10px] uppercase tracking-wider text-zinc-500">
                Ganados (G)
              </span>
              <input
                type="number"
                min={0}
                value={leagueForm.won}
                onChange={(e) =>
                  setLeagueForm({ ...leagueForm, won: Number(e.target.value) })
                }
                className="luxury-input font-tabular px-3 py-1.5 text-xs"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-[10px] uppercase tracking-wider text-zinc-500">
                Empatados (E)
              </span>
              <input
                type="number"
                min={0}
                value={leagueForm.drawn}
                onChange={(e) =>
                  setLeagueForm({ ...leagueForm, drawn: Number(e.target.value) })
                }
                className="luxury-input font-tabular px-3 py-1.5 text-xs"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-[10px] uppercase tracking-wider text-zinc-500">
                Perdidos (P)
              </span>
              <input
                type="number"
                min={0}
                value={leagueForm.lost}
                onChange={(e) =>
                  setLeagueForm({ ...leagueForm, lost: Number(e.target.value) })
                }
                className="luxury-input font-tabular px-3 py-1.5 text-xs"
              />
            </label>
          </div>
          <textarea
            rows={2}
            placeholder="Descripción breve (opcional)..."
            value={leagueForm.description}
            onChange={(e) =>
              setLeagueForm({ ...leagueForm, description: e.target.value })
            }
            className="luxury-input w-full px-3 py-2 text-xs"
          />
          <div className="flex justify-end">
            <button type="submit" className="pill-primary px-5 py-2 text-xs">
              Guardar Liga
            </button>
          </div>
        </form>

        {editingLeague && (
          <form
            onSubmit={updateLeague}
            className="editorial-card space-y-4 border-[#4f8bff]/40 p-5"
          >
            <div className="flex items-center justify-between border-b border-white/[0.07] pb-3">
              <h4 className="text-sm font-medium text-white">
                Editar Liga: {editingLeague.name}
              </h4>
              <button
                type="button"
                onClick={() => setEditingLeague(null)}
                className="text-zinc-400 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              <input
                type="text"
                required
                value={editingLeague.name}
                onChange={(e) =>
                  setEditingLeague({ ...editingLeague, name: e.target.value })
                }
                className="luxury-input px-3 py-2 text-xs"
              />
              <input
                type="text"
                value={editingLeague.season}
                onChange={(e) =>
                  setEditingLeague({ ...editingLeague, season: e.target.value })
                }
                className="luxury-input px-3 py-2 text-xs"
              />
              <select
                value={editingLeague.status}
                onChange={(e) =>
                  setEditingLeague({
                    ...editingLeague,
                    status: e.target.value as League['status'],
                  })
                }
                className="luxury-input px-3 py-2 text-xs"
              >
                <option value="active">Activa</option>
                <option value="upcoming">Próxima</option>
                <option value="completed">Finalizada</option>
              </select>
              <input
                type="text"
                placeholder="División"
                value={editingLeague.division ?? ''}
                onChange={(e) =>
                  setEditingLeague({
                    ...editingLeague,
                    division: e.target.value,
                  })
                }
                className="luxury-input px-3 py-2 text-xs"
              />
              <input
                type="number"
                placeholder="Posición"
                value={editingLeague.current_position ?? 1}
                onChange={(e) =>
                  setEditingLeague({
                    ...editingLeague,
                    current_position: Number(e.target.value),
                  })
                }
                className="luxury-input font-tabular px-3 py-2 text-xs"
              />
              <input
                type="number"
                placeholder="Puntos"
                value={editingLeague.points}
                onChange={(e) =>
                  setEditingLeague({
                    ...editingLeague,
                    points: Number(e.target.value),
                  })
                }
                className="luxury-input font-tabular px-3 py-2 text-xs"
              />
            </div>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <label className="flex flex-col gap-1">
                <span className="text-[10px] uppercase text-zinc-500">PJ</span>
                <input
                  type="number"
                  min={0}
                  value={editingLeague.played}
                  onChange={(e) =>
                    setEditingLeague({
                      ...editingLeague,
                      played: Number(e.target.value),
                    })
                  }
                  className="luxury-input font-tabular px-3 py-1.5 text-xs"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="text-[10px] uppercase text-zinc-500">G</span>
                <input
                  type="number"
                  min={0}
                  value={editingLeague.won}
                  onChange={(e) =>
                    setEditingLeague({
                      ...editingLeague,
                      won: Number(e.target.value),
                    })
                  }
                  className="luxury-input font-tabular px-3 py-1.5 text-xs"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="text-[10px] uppercase text-zinc-500">E</span>
                <input
                  type="number"
                  min={0}
                  value={editingLeague.drawn}
                  onChange={(e) =>
                    setEditingLeague({
                      ...editingLeague,
                      drawn: Number(e.target.value),
                    })
                  }
                  className="luxury-input font-tabular px-3 py-1.5 text-xs"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="text-[10px] uppercase text-zinc-500">P</span>
                <input
                  type="number"
                  min={0}
                  value={editingLeague.lost}
                  onChange={(e) =>
                    setEditingLeague({
                      ...editingLeague,
                      lost: Number(e.target.value),
                    })
                  }
                  className="luxury-input font-tabular px-3 py-1.5 text-xs"
                />
              </label>
            </div>
            <textarea
              rows={2}
              value={editingLeague.description ?? ''}
              onChange={(e) =>
                setEditingLeague({
                  ...editingLeague,
                  description: e.target.value,
                })
              }
              className="luxury-input w-full px-3 py-2 text-xs"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditingLeague(null)}
                className="pill-outline px-4 py-1.5 text-xs"
              >
                Cancelar
              </button>
              <button type="submit" className="pill-primary px-5 py-1.5 text-xs">
                <Check className="h-3.5 w-3.5" /> Actualizar Liga
              </button>
            </div>
          </form>
        )}

        <div className="grid gap-3 md:grid-cols-2">
          {leagues.map((l) => (
            <div
              key={l.id}
              className="editorial-card flex items-center justify-between gap-3 p-4"
            >
              <div className="min-w-0">
                <p className="truncate font-medium text-white">{l.name}</p>
                <p className="font-tabular truncate text-xs text-zinc-400">
                  {l.season} · Pos #{l.current_position ?? '-'} · {l.played}PJ (
                  {l.won}G {l.drawn}E {l.lost}P) · {l.points} pts
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-1">
                <button
                  type="button"
                  onClick={() => setEditingLeague(l)}
                  title="Editar liga"
                  className="rounded-lg p-1.5 text-zinc-400 transition hover:bg-white/[0.06] hover:text-white"
                >
                  <Edit3 className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => deleteLeague(l.id)}
                  title="Eliminar liga"
                  className="rounded-lg p-1.5 text-zinc-500 transition hover:bg-rose-500/15 hover:text-rose-300"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (section === 'trophies') {
    const createTrophy = async (e: React.FormEvent) => {
      e.preventDefault();
      const supabase = createClient();
      const { data, error } = await supabase
        .from('trophies')
        .insert({
          title: trophyForm.title.trim(),
          competition: trophyForm.competition.trim(),
          season: trophyForm.season.trim(),
          awarded_date: trophyForm.awarded_date || null,
          description: trophyForm.description.trim() || null,
          tier: trophyForm.tier,
          image_url: trophyForm.image_url || null,
          image_public_id: trophyForm.image_public_id || null,
        })
        .select('*')
        .single();

      if (error) return onNotify(`Error: ${error.message}`);
      setTrophies((prev) => [data as Trophy, ...prev]);
      setTrophyForm({
        title: '',
        competition: '',
        season: '2026',
        awarded_date: '',
        description: '',
        tier: 'gold',
        image_url: '',
        image_public_id: '',
      });
      onNotify('Trofeo guardado en Supabase.');
    };

    const updateTrophy = async (e: React.FormEvent) => {
      e.preventDefault();
      if (!editingTrophy) return;
      const supabase = createClient();
      const { data, error } = await supabase
        .from('trophies')
        .update({
          title: editingTrophy.title.trim(),
          competition: editingTrophy.competition.trim(),
          season: editingTrophy.season.trim(),
          awarded_date: editingTrophy.awarded_date || null,
          description: editingTrophy.description?.trim() || null,
          tier: editingTrophy.tier,
          image_url: editingTrophy.image_url || null,
          image_public_id: editingTrophy.image_public_id || null,
        })
        .eq('id', editingTrophy.id)
        .select('*')
        .single();

      if (error) return onNotify(`Error: ${error.message}`);
      setTrophies((prev) =>
        prev.map((t) => (t.id === editingTrophy.id ? (data as Trophy) : t))
      );
      setEditingTrophy(null);
      onNotify('Trofeo actualizado.');
    };

    const deleteTrophy = async (id: string) => {
      const supabase = createClient();
      const { error } = await supabase.from('trophies').delete().eq('id', id);
      if (error) return onNotify(`Error: ${error.message}`);
      setTrophies((prev) => prev.filter((t) => t.id !== id));
      if (editingTrophy?.id === id) setEditingTrophy(null);
      onNotify('Trofeo eliminado.');
    };

    return (
      <div className="space-y-6">
        <form onSubmit={createTrophy} className="editorial-card space-y-4 p-5">
          <h3 className="flex items-center gap-2 text-sm font-medium uppercase tracking-wider text-[#d4bf92]">
            <Award className="h-4 w-4" /> Añadir Trofeo
          </h3>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            <input
              type="text"
              required
              placeholder="Título *"
              value={trophyForm.title}
              onChange={(e) =>
                setTrophyForm({ ...trophyForm, title: e.target.value })
              }
              className="luxury-input px-3 py-2 text-xs"
            />
            <input
              type="text"
              required
              placeholder="Competición *"
              value={trophyForm.competition}
              onChange={(e) =>
                setTrophyForm({ ...trophyForm, competition: e.target.value })
              }
              className="luxury-input px-3 py-2 text-xs"
            />
            <input
              type="text"
              required
              placeholder="Temporada"
              value={trophyForm.season}
              onChange={(e) =>
                setTrophyForm({ ...trophyForm, season: e.target.value })
              }
              className="luxury-input px-3 py-2 text-xs"
            />
            <input
              type="date"
              value={trophyForm.awarded_date}
              onChange={(e) =>
                setTrophyForm({ ...trophyForm, awarded_date: e.target.value })
              }
              className="luxury-input font-tabular px-3 py-2 text-xs"
            />
            <select
              value={trophyForm.tier}
              onChange={(e) =>
                setTrophyForm({
                  ...trophyForm,
                  tier: e.target.value as Trophy['tier'],
                })
              }
              className="luxury-input px-3 py-2 text-xs"
            >
              <option value="gold">Oro (Campeón)</option>
              <option value="silver">Plata (Finalista)</option>
              <option value="special">Especial</option>
            </select>
          </div>
          <textarea
            rows={2}
            placeholder="Descripción del título..."
            value={trophyForm.description}
            onChange={(e) =>
              setTrophyForm({ ...trophyForm, description: e.target.value })
            }
            className="luxury-input w-full px-3 py-2 text-xs"
          />
          <CloudinaryUploader
            folder="interxi-fc/trophies"
            accept="image/*"
            label="Subir foto o banner del trofeo a Cloudinary"
            onUploaded={(res) =>
              setTrophyForm((prev) => ({
                ...prev,
                image_url: res.url,
                image_public_id: res.publicId,
              }))
            }
          />
          <div className="flex justify-end">
            <button type="submit" className="pill-primary px-5 py-2 text-xs">
              Añadir a Vitrina
            </button>
          </div>
        </form>

        {editingTrophy && (
          <form
            onSubmit={updateTrophy}
            className="editorial-card space-y-4 border-[#d4bf92]/40 p-5"
          >
            <div className="flex items-center justify-between border-b border-white/[0.07] pb-3">
              <h4 className="text-sm font-medium text-white">
                Editar Trofeo: {editingTrophy.title}
              </h4>
              <button
                type="button"
                onClick={() => setEditingTrophy(null)}
                className="text-zinc-400 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
              <input
                type="text"
                required
                value={editingTrophy.title}
                onChange={(e) =>
                  setEditingTrophy({ ...editingTrophy, title: e.target.value })
                }
                className="luxury-input px-3 py-2 text-xs"
              />
              <input
                type="text"
                required
                value={editingTrophy.competition}
                onChange={(e) =>
                  setEditingTrophy({
                    ...editingTrophy,
                    competition: e.target.value,
                  })
                }
                className="luxury-input px-3 py-2 text-xs"
              />
              <input
                type="text"
                required
                value={editingTrophy.season}
                onChange={(e) =>
                  setEditingTrophy({ ...editingTrophy, season: e.target.value })
                }
                className="luxury-input px-3 py-2 text-xs"
              />
              <input
                type="date"
                value={editingTrophy.awarded_date ?? ''}
                onChange={(e) =>
                  setEditingTrophy({
                    ...editingTrophy,
                    awarded_date: e.target.value,
                  })
                }
                className="luxury-input font-tabular px-3 py-2 text-xs"
              />
              <select
                value={editingTrophy.tier}
                onChange={(e) =>
                  setEditingTrophy({
                    ...editingTrophy,
                    tier: e.target.value as Trophy['tier'],
                  })
                }
                className="luxury-input px-3 py-2 text-xs"
              >
                <option value="gold">Oro</option>
                <option value="silver">Plata</option>
                <option value="special">Especial</option>
              </select>
            </div>
            <textarea
              rows={2}
              value={editingTrophy.description ?? ''}
              onChange={(e) =>
                setEditingTrophy({
                  ...editingTrophy,
                  description: e.target.value,
                })
              }
              className="luxury-input w-full px-3 py-2 text-xs"
            />
            <CloudinaryUploader
              folder="interxi-fc/trophies"
              accept="image/*"
              label="Actualizar foto del trofeo"
              currentUrl={editingTrophy.image_url}
              onUploaded={(res) =>
                setEditingTrophy((prev) =>
                  prev
                    ? { ...prev, image_url: res.url, image_public_id: res.publicId }
                    : null
                )
              }
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditingTrophy(null)}
                className="pill-outline px-4 py-1.5 text-xs"
              >
                Cancelar
              </button>
              <button type="submit" className="pill-primary px-5 py-1.5 text-xs">
                <Check className="h-3.5 w-3.5" /> Actualizar Trofeo
              </button>
            </div>
          </form>
        )}

        <div className="grid gap-3 md:grid-cols-2">
          {trophies.map((t) => (
            <div
              key={t.id}
              className="editorial-card flex items-center justify-between gap-3 p-4"
            >
              <div className="min-w-0">
                <p className="truncate font-medium text-white">{t.title}</p>
                <p className="truncate text-xs text-[#d4bf92]">
                  {t.competition} · {t.season}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-1">
                <button
                  type="button"
                  onClick={() => setEditingTrophy(t)}
                  title="Editar trofeo"
                  className="rounded-lg p-1.5 text-zinc-400 transition hover:bg-white/[0.06] hover:text-white"
                >
                  <Edit3 className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => deleteTrophy(t.id)}
                  title="Eliminar trofeo"
                  className="rounded-lg p-1.5 text-zinc-500 transition hover:bg-rose-500/15 hover:text-rose-300"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // History & Club Settings
  const saveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    const supabase = createClient();
    const { data, error } = await supabase
      .from('club_settings')
      .update({
        tagline: clubForm.tagline.trim(),
        founded_year: Number(clubForm.founded_year),
        manifesto: clubForm.manifesto.trim(),
      })
      .eq('id', 1)
      .select('*')
      .single();

    if (error) return onNotify(`Error: ${error.message}`);
    setSettings(data as ClubSettings);
    onNotify('Identidad del club actualizada.');
  };

  const createHistoryItem = async (e: React.FormEvent) => {
    e.preventDefault();
    const supabase = createClient();
    const { data, error } = await supabase
      .from('club_history')
      .insert({
        era_label: historyForm.era_label.trim(),
        event_date: historyForm.event_date || null,
        title: historyForm.title.trim(),
        description: historyForm.description.trim(),
        highlight_stat: historyForm.highlight_stat.trim() || null,
        media_url: historyForm.media_url || null,
        media_type: historyForm.media_type,
        media_public_id: historyForm.media_public_id || null,
        sort_order: Number(historyForm.sort_order),
      })
      .select('*')
      .single();

    if (error) return onNotify(`Error: ${error.message}`);
    setHistory((prev) => [...prev, data as ClubHistoryItem]);
    setHistoryForm((p) => ({
      ...p,
      title: '',
      description: '',
      highlight_stat: '',
      media_url: '',
      media_public_id: '',
      sort_order: p.sort_order + 1,
    }));
    onNotify('Hito histórico añadido.');
  };

  const updateHistoryItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingHistory) return;
    const supabase = createClient();
    const { data, error } = await supabase
      .from('club_history')
      .update({
        era_label: editingHistory.era_label.trim(),
        event_date: editingHistory.event_date || null,
        title: editingHistory.title.trim(),
        description: editingHistory.description.trim(),
        highlight_stat: editingHistory.highlight_stat?.trim() || null,
        media_url: editingHistory.media_url || null,
        media_type: editingHistory.media_type,
        media_public_id: editingHistory.media_public_id || null,
        sort_order: Number(editingHistory.sort_order) || 0,
      })
      .eq('id', editingHistory.id)
      .select('*')
      .single();

    if (error) return onNotify(`Error: ${error.message}`);
    setHistory((prev) =>
      prev.map((h) =>
        h.id === editingHistory.id ? (data as ClubHistoryItem) : h
      )
    );
    setEditingHistory(null);
    onNotify('Hito histórico actualizado.');
  };

  const deleteHistoryItem = async (id: string) => {
    const supabase = createClient();
    const { error } = await supabase.from('club_history').delete().eq('id', id);
    if (error) return onNotify(`Error: ${error.message}`);
    setHistory((prev) => prev.filter((h) => h.id !== id));
    if (editingHistory?.id === id) setEditingHistory(null);
    onNotify('Hito eliminado.');
  };

  return (
    <div className="space-y-6">
      <form onSubmit={saveSettings} className="editorial-card space-y-4 p-5">
        <h3 className="flex items-center gap-2 text-sm font-medium uppercase tracking-wider text-[#4f8bff]">
          <Shield className="h-4 w-4" /> Identidad de InterXI FC
        </h3>
        <div className="grid gap-3 sm:grid-cols-3">
          <input
            type="text"
            value={clubForm.tagline}
            onChange={(e) =>
              setClubForm({ ...clubForm, tagline: e.target.value })
            }
            placeholder="Lema"
            className="luxury-input px-3 py-2 text-xs sm:col-span-2"
          />
          <input
            type="number"
            value={clubForm.founded_year}
            onChange={(e) =>
              setClubForm({ ...clubForm, founded_year: Number(e.target.value) })
            }
            placeholder="Año fundación"
            className="luxury-input font-tabular px-3 py-2 text-xs"
          />
        </div>
        <textarea
          rows={3}
          value={clubForm.manifesto}
          onChange={(e) =>
            setClubForm({ ...clubForm, manifesto: e.target.value })
          }
          placeholder="Manifiesto e historia principal del club..."
          className="luxury-input w-full px-3 py-2 text-xs"
        />
        <div className="flex justify-end">
          <button type="submit" className="pill-outline px-4 py-2 text-xs">
            <Save className="h-3.5 w-3.5 text-[#4f8bff]" /> Guardar Identidad
          </button>
        </div>
      </form>

      <form
        onSubmit={createHistoryItem}
        className="editorial-card space-y-4 p-5"
      >
        <h3 className="flex items-center gap-2 text-sm font-medium uppercase tracking-wider text-[#4f8bff]">
          <History className="h-4 w-4" /> Añadir Hito a la Línea Temporal
        </h3>
        <div className="grid gap-3 sm:grid-cols-3">
          <input
            type="text"
            required
            placeholder="Etapa (ej. 2026 · La Conquista)"
            value={historyForm.era_label}
            onChange={(e) =>
              setHistoryForm({ ...historyForm, era_label: e.target.value })
            }
            className="luxury-input px-3 py-2 text-xs"
          />
          <input
            type="text"
            required
            placeholder="Título del hito *"
            value={historyForm.title}
            onChange={(e) =>
              setHistoryForm({ ...historyForm, title: e.target.value })
            }
            className="luxury-input px-3 py-2 text-xs"
          />
          <input
            type="text"
            placeholder="Dato destacado (ej. 20 Partidos Invictos)"
            value={historyForm.highlight_stat}
            onChange={(e) =>
              setHistoryForm({ ...historyForm, highlight_stat: e.target.value })
            }
            className="luxury-input px-3 py-2 text-xs"
          />
        </div>
        <textarea
          rows={2}
          required
          placeholder="Relato del momento histórico..."
          value={historyForm.description}
          onChange={(e) =>
            setHistoryForm({ ...historyForm, description: e.target.value })
          }
          className="luxury-input w-full px-3 py-2 text-xs"
        />
        <CloudinaryUploader
          folder="interxi-fc/history"
          accept="image/*,video/*"
          label="Subir foto o video del hito a Cloudinary (opcional)"
          onUploaded={(res) =>
            setHistoryForm((prev) => ({
              ...prev,
              media_url: res.url,
              media_type: res.mediaType,
              media_public_id: res.publicId,
            }))
          }
        />
        <div className="flex justify-end">
          <button type="submit" className="pill-primary px-5 py-2 text-xs">
            Publicar Hito
          </button>
        </div>
      </form>

      {editingHistory && (
        <form
          onSubmit={updateHistoryItem}
          className="editorial-card space-y-4 border-[#4f8bff]/40 p-5"
        >
          <div className="flex items-center justify-between border-b border-white/[0.07] pb-3">
            <h4 className="text-sm font-medium text-white">
              Editar Hito: {editingHistory.title}
            </h4>
            <button
              type="button"
              onClick={() => setEditingHistory(null)}
              className="text-zinc-400 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <input
              type="text"
              required
              value={editingHistory.era_label}
              onChange={(e) =>
                setEditingHistory({
                  ...editingHistory,
                  era_label: e.target.value,
                })
              }
              className="luxury-input px-3 py-2 text-xs"
            />
            <input
              type="text"
              required
              value={editingHistory.title}
              onChange={(e) =>
                setEditingHistory({ ...editingHistory, title: e.target.value })
              }
              className="luxury-input px-3 py-2 text-xs"
            />
            <input
              type="text"
              placeholder="Dato destacado"
              value={editingHistory.highlight_stat ?? ''}
              onChange={(e) =>
                setEditingHistory({
                  ...editingHistory,
                  highlight_stat: e.target.value,
                })
              }
              className="luxury-input px-3 py-2 text-xs"
            />
          </div>
          <textarea
            rows={2}
            required
            value={editingHistory.description}
            onChange={(e) =>
              setEditingHistory({
                ...editingHistory,
                description: e.target.value,
              })
            }
            className="luxury-input w-full px-3 py-2 text-xs"
          />
          <CloudinaryUploader
            folder="interxi-fc/history"
            accept="image/*,video/*"
            label="Actualizar foto o video del hito"
            currentUrl={editingHistory.media_url}
            currentType={editingHistory.media_type}
            onUploaded={(res) =>
              setEditingHistory((prev) =>
                prev
                  ? {
                      ...prev,
                      media_url: res.url,
                      media_type: res.mediaType,
                      media_public_id: res.publicId,
                    }
                  : null
              )
            }
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setEditingHistory(null)}
              className="pill-outline px-4 py-1.5 text-xs"
            >
              Cancelar
            </button>
            <button type="submit" className="pill-primary px-5 py-1.5 text-xs">
              <Check className="h-3.5 w-3.5" /> Actualizar Hito
            </button>
          </div>
        </form>
      )}

      <div className="space-y-2.5">
        {history.map((h) => (
          <div
            key={h.id}
            className="editorial-card flex items-center justify-between gap-3 p-4"
          >
            <div className="min-w-0">
              <p className="text-[11px] font-medium uppercase tracking-wider text-[#4f8bff]">
                {h.era_label}
              </p>
              <p className="truncate font-medium text-white">{h.title}</p>
            </div>
            <div className="flex shrink-0 items-center gap-1">
              <button
                type="button"
                onClick={() => setEditingHistory(h)}
                title="Editar hito"
                className="rounded-lg p-1.5 text-zinc-400 transition hover:bg-white/[0.06] hover:text-white"
              >
                <Edit3 className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => deleteHistoryItem(h.id)}
                title="Eliminar hito"
                className="rounded-lg p-1.5 text-zinc-500 transition hover:bg-rose-500/15 hover:text-rose-300"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
