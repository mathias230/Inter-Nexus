import { Database, AlertTriangle } from 'lucide-react';

export function SupabaseSetupNotice() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12">
      <div className="editorial-card p-6 sm:p-8">
        <div className="flex items-start gap-4">
          <div className="rounded-xl border border-[#d4bf92]/40 bg-[#d4bf92]/10 p-3 text-[#d4bf92]">
            <AlertTriangle className="h-6 w-6" />
          </div>
          <div className="space-y-3">
            <h2 className="text-xl font-medium text-white">
              Conecta tu base de datos Supabase
            </h2>
            <p className="text-sm leading-relaxed text-zinc-400">
              Esta plataforma guarda el <strong className="text-white">100% de la información en Supabase</strong> y
              las fotos/videos en <strong className="text-white">Cloudinary</strong>.
              Todavía faltan tus claves en <code className="rounded bg-white/[0.06] px-1.5 py-0.5 font-mono text-xs text-[#4f8bff]">.env.local</code>.
            </p>
            <ol className="list-decimal space-y-1.5 pl-5 text-xs text-zinc-400">
              <li>
                Copia <code className="font-mono text-zinc-200">.env.example</code> a{' '}
                <code className="font-mono text-zinc-200">.env.local</code> y pega tu URL y Anon Key de Supabase + tus credenciales de Cloudinary.
              </li>
              <li>
                Ejecuta <code className="font-mono text-zinc-200">supabase/schema.sql</code> en el SQL Editor de Supabase.
              </li>
              <li>
                Reinicia el servidor (<code className="font-mono text-zinc-200">npm run dev</code>). El primer usuario que se registre quedará automáticamente como <strong className="text-white">Admin</strong>.
              </li>
            </ol>
            <div className="flex items-center gap-2 pt-1 text-xs font-medium text-[#4f8bff]">
              <Database className="h-4 w-4" />
              Estado actual: esperando credenciales en .env.local
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
