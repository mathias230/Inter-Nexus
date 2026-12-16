# InterXI FC · Milano Eternal — Guía Rápida de Conexión (Supabase + Cloudinary)

Toda la información de la plataforma se guarda **100% en Supabase** y todas las fotos y videos se alojan en **Cloudinary**.

## 1. Variables de entorno (`.env.local`)
Copia `.env.example` a `.env.local` y completa tus claves:

```env
NEXT_PUBLIC_SUPABASE_URL=https://tu-proyecto.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=tu-anon-key

NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME=tu-cloud-name
CLOUDINARY_API_KEY=tu-api-key
CLOUDINARY_API_SECRET=tu-api-secret
```

*(Opcional: si prefieres subida sin firma en Cloudinary, deja vacíos `CLOUDINARY_API_KEY` y `CLOUDINARY_API_SECRET` y configura `NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET` con un preset unsigned en Cloudinary).*

## 2. Base de datos en Supabase
1. Abre tu proyecto en **Supabase -> SQL Editor**.
2. Pega y ejecuta completo el archivo [`supabase/schema.sql`](supabase/schema.sql).
   - Esto crea todas las tablas (`profiles`, `club_settings`, `leagues`, `matches`, `match_player_stats`, `trophies`, `club_history`, `media_gallery`).
   - Activa **Row-Level Security (RLS)** y el **Trigger de seguridad** que impide que un jugador edite estadísticas de otro jugador o partidos en los que no fue convocado.

## 3. Primer Admin y flujo de jugadores
1. Arranca la web con `npm run dev`.
2. Entra a `/register` y crea **tu propia cuenta primero**: el trigger de PostgreSQL asigna automáticamente el rol **Admin** (`approved`) al primer usuario registrado.
3. Cuando tus jugadores (como Ernan) se registren en `/register`:
   - Entran en estado `pending`.
   - Tú vas a **`/admin` -> Jugadores** y los apruebas.
4. Para un partido:
   - En **`/admin` -> Partidos & Alineaciones**, agregas a Ernan a la alineación (`Titular` o `Suplente`).
   - Cuando termina el partido, cambias su estado a **Finalizado** (manteniéndolo **Abierto**).
   - Ernan inicia sesión, entra al partido `/matches/[id]` y verá habilitado **únicamente su propio botón** para subir sus estadísticas (y captura/video opcional a Cloudinary).
   - Tú como **Admin** puedes editar las estadísticas de todos los jugadores sin excepciones y bloquear el partido cuando esté cerrado.
