'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { LogIn, AlertCircle, ArrowRight } from 'lucide-react';
import { createClient, isSupabaseConfigured } from '@/lib/supabase/client';
import { translateAuthError } from '@/lib/auth-errors';
import { ClubCrest } from '@/components/ClubCrest';
import { useAuth } from '@/components/AuthProvider';

export default function LoginPage() {
  const router = useRouter();
  const { refreshProfile } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isSupabaseConfigured()) {
      setError('El acceso no está disponible en este momento.');
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const supabase = createClient();
      const { error: signInErr } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (signInErr) {
        throw new Error(signInErr.message);
      }

      await refreshProfile();
      router.push('/');
      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error
          ? translateAuthError(err.message)
          : 'No se pudo iniciar sesión.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto flex min-h-[calc(100vh-10rem)] max-w-md items-center px-4 py-12">
      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        className="editorial-card w-full space-y-6 p-7 sm:p-9"
      >
        <div className="flex flex-col items-center text-center">
          <ClubCrest size="md" showOrbit />
          <h1 className="mt-5 text-2xl font-light text-white">Acceso</h1>
          <p className="mt-1.5 text-xs text-zinc-400">
            Inicia sesión para editar tus estadísticas de partido o administrar el club.
          </p>
        </div>

        <form onSubmit={handleLogin} className="space-y-4">
          <label className="flex flex-col gap-1.5">
            <span className="text-xs text-zinc-400">Correo electrónico</span>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="ernan@interxifc.com"
              className="luxury-input px-3.5 py-2.5 text-sm"
            />
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="text-xs text-zinc-400">Contraseña</span>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="luxury-input px-3.5 py-2.5 text-sm"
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
            disabled={loading}
            className="pill-primary w-full py-3 text-xs disabled:opacity-60"
          >
            <LogIn className="h-3.5 w-3.5" />
            {loading ? 'Verificando...' : 'Entrar'}
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </form>

        <p className="text-center text-xs text-zinc-500">
          ¿Aún no tienes cuenta?{' '}
          <Link
            href="/register"
            className="text-white underline transition hover:text-[#4f8bff]"
          >
            Regístrate aquí
          </Link>
        </p>
      </motion.div>
    </div>
  );
}
