'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { UserPlus, CheckCircle2, AlertCircle, ArrowRight } from 'lucide-react';
import { createClient, isSupabaseConfigured } from '@/lib/supabase/client';
import { translateAuthError } from '@/lib/auth-errors';
import {
  fetchTakenJerseys,
  findJerseyConflict,
  findNextFreeJersey,
  type TakenJersey,
} from '@/lib/jerseys';
import { POSITIONS } from '@/lib/formations';
import { ClubCrest } from '@/components/ClubCrest';

export default function RegisterPage() {
  const [form, setForm] = useState({
    email: '',
    password: '',
    gamertag: '',
    full_name: '',
    primary_position: 'MC',
    jersey_number: 10,
  });
  const [takenJerseys, setTakenJerseys] = useState<TakenJersey[]>([]);
  const [touchedJersey, setTouchedJersey] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    let active = true;
    const loadJerseys = async () => {
      const taken = await fetchTakenJerseys();
      if (!active) return;
      setTakenJerseys(taken);
      if (!touchedJersey) {
        setForm((prev) => ({
          ...prev,
          jersey_number: findNextFreeJersey(taken, prev.jersey_number),
        }));
      }
    };
    void loadJerseys();

    const onRealtime = (ev: Event) => {
      const detail = (ev as CustomEvent<{ table?: string }>).detail;
      if (detail?.table === 'profiles') {
        void loadJerseys();
      }
    };
    window.addEventListener('interxi:realtime', onRealtime);
    return () => {
      active = false;
      window.removeEventListener('interxi:realtime', onRealtime);
    };
  }, [touchedJersey]);

  const jerseyConflict = findJerseyConflict(takenJerseys, form.jersey_number);

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isSupabaseConfigured()) {
      setError('El registro no está disponible en este momento.');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const latestTaken = await fetchTakenJerseys();
      setTakenJerseys(latestTaken);
      const conflict = findJerseyConflict(latestTaken, form.jersey_number);
      if (conflict) {
        throw new Error(
          `El dorsal #${form.jersey_number} ya está ocupado (${conflict.owner_gamertag}). Elige otro número disponible.`
        );
      }

      const supabase = createClient();
      const { error: signUpErr } = await supabase.auth.signUp({
        email: form.email.trim(),
        password: form.password,
        options: {
          data: {
            gamertag: form.gamertag.trim(),
            full_name: form.full_name.trim(),
            primary_position: form.primary_position,
            jersey_number: String(form.jersey_number),
          },
        },
      });

      if (signUpErr) {
        throw new Error(signUpErr.message);
      }

      setSuccess(true);
    } catch (err) {
      setError(
        err instanceof Error
          ? translateAuthError(err.message)
          : 'Error al registrar la cuenta.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto flex min-h-[calc(100vh-10rem)] max-w-lg items-center px-4 py-12">
      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        className="editorial-card w-full space-y-6 p-7 sm:p-9"
      >
        <div className="flex flex-col items-center text-center">
          <ClubCrest size="md" showOrbit />
          <h1 className="mt-5 text-2xl font-light text-white">
            Registro de Jugador
          </h1>
          <p className="mt-1.5 text-xs text-zinc-400">
            Crea tu cuenta. El Admin aprobará tu perfil para activar tu ficha en la plantilla.
          </p>
        </div>

        {success ? (
          <div className="space-y-4 rounded-xl border border-white/15 bg-[#07080b] p-6 text-center">
            <CheckCircle2 className="mx-auto h-7 w-7 text-[#4f8bff]" />
            <h2 className="text-lg font-medium text-white">
              Cuenta creada con éxito
            </h2>
            <p className="text-xs leading-relaxed text-zinc-400">
              Si tu proyecto pide confirmar correo, revisa tu bandeja. El primer usuario registrado queda automáticamente como Admin; los siguientes esperan aprobación en /admin.
            </p>
            <Link href="/login" className="pill-primary px-6 py-2.5 text-xs">
              Ir a Iniciar Sesión
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        ) : (
          <form onSubmit={handleRegister} className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="flex flex-col gap-1.5">
                <span className="text-xs text-zinc-400">Gamertag / ID *</span>
                <input
                  type="text"
                  required
                  value={form.gamertag}
                  onChange={(e) =>
                    setForm({ ...form, gamertag: e.target.value })
                  }
                  placeholder="Ej. ErnanXI"
                  className="luxury-input px-3 py-2 text-sm"
                />
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="text-xs text-zinc-400">Nombre (Opcional)</span>
                <input
                  type="text"
                  value={form.full_name}
                  onChange={(e) =>
                    setForm({ ...form, full_name: e.target.value })
                  }
                  placeholder="Ej. Ernan"
                  className="luxury-input px-3 py-2 text-sm"
                />
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="text-xs text-zinc-400">
                  Posición Principal
                </span>
                <select
                  value={form.primary_position}
                  onChange={(e) =>
                    setForm({ ...form, primary_position: e.target.value })
                  }
                  className="luxury-input px-3 py-2 text-sm"
                >
                  {POSITIONS.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="flex items-center justify-between gap-2 text-xs text-zinc-400">
                  <span>Dorsal (1-99)</span>
                  {form.jersey_number >= 1 && form.jersey_number <= 99 && (
                    <span
                      className={
                        jerseyConflict
                          ? 'font-medium text-rose-400'
                          : 'font-medium text-emerald-400'
                      }
                    >
                      {jerseyConflict ? 'Ocupado' : 'Disponible'}
                    </span>
                  )}
                </span>
                <input
                  type="number"
                  required
                  min={1}
                  max={99}
                  value={form.jersey_number || ''}
                  onChange={(e) => {
                    setTouchedJersey(true);
                    setForm({
                      ...form,
                      jersey_number: Number(e.target.value),
                    });
                  }}
                  className={`luxury-input font-tabular px-3 py-2 text-sm ${
                    jerseyConflict ? 'border-rose-500/60 focus:border-rose-400' : ''
                  }`}
                />
                {jerseyConflict && (
                  <span className="text-[11px] text-rose-400">
                    Ocupado por {jerseyConflict.owner_gamertag}. No se puede elegir.
                  </span>
                )}
              </label>
            </div>

            <label className="flex flex-col gap-1.5">
              <span className="text-xs text-zinc-400">
                Correo electrónico *
              </span>
              <input
                type="email"
                required
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="jugador@interxifc.com"
                className="luxury-input px-3 py-2 text-sm"
              />
            </label>

            <label className="flex flex-col gap-1.5">
              <span className="text-xs text-zinc-400">
                Contraseña (mín. 6 caracteres) *
              </span>
              <input
                type="password"
                required
                minLength={6}
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                placeholder="••••••••"
                className="luxury-input px-3 py-2 text-sm"
              />
            </label>

            {error && (
              <div className="flex items-center gap-2 rounded-xl border border-rose-500/40 bg-rose-950/20 px-3 py-2 text-xs text-rose-200">
                <AlertCircle className="h-4 w-4 shrink-0 text-rose-400" />
                <span>{error}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={loading || Boolean(jerseyConflict)}
              className="pill-primary w-full py-3 text-xs disabled:opacity-60"
            >
              <UserPlus className="h-3.5 w-3.5" />
              {loading ? 'Registrando...' : 'Crear Cuenta'}
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </form>
        )}

        <p className="text-center text-xs text-zinc-500">
          ¿Ya tienes cuenta?{' '}
          <Link
            href="/login"
            className="text-white underline transition hover:text-[#4f8bff]"
          >
            Inicia sesión
          </Link>
        </p>
      </motion.div>
    </div>
  );
}
