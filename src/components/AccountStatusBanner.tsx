'use client';

import { Clock, ShieldAlert } from 'lucide-react';
import { useAuth } from './AuthProvider';

export function AccountStatusBanner() {
  const { user, profile, loading } = useAuth();

  if (loading || !user || !profile) return null;

  if (profile.status === 'pending') {
    return (
      <div className="relative z-10 border-b border-[#d4bf92]/25 bg-[#16130c]/90 px-4 py-2.5 text-xs text-[#e5d5ad]">
        <div className="mx-auto flex max-w-7xl items-center justify-center gap-2 text-center">
          <Clock className="h-3.5 w-3.5 shrink-0 text-[#d4bf92]" />
          <span>
            Hola <strong>{profile.gamertag}</strong>: tu cuenta está{' '}
            <strong>pendiente de aprobación</strong> por el Admin para aparecer en la plantilla y editar tus estadísticas de partido.
          </span>
        </div>
      </div>
    );
  }

  if (profile.status === 'rejected') {
    return (
      <div className="relative z-10 border-b border-rose-500/25 bg-rose-950/40 px-4 py-2.5 text-xs text-rose-200">
        <div className="mx-auto flex max-w-7xl items-center justify-center gap-2 text-center">
          <ShieldAlert className="h-3.5 w-3.5 shrink-0 text-rose-400" />
          <span>
            Tu solicitud de cuenta fue rechazada. Contacta al Admin de InterXI FC si necesitas revisión.
          </span>
        </div>
      </div>
    );
  }

  return null;
}
