-- ============================================================================
-- InterXI FC · Migración v2: Dorsales Únicos, Discord Webhook & Tiempo Real
-- ============================================================================
-- Ejecuta este script completo en el SQL Editor de Supabase.
-- Es idempotente (puedes ejecutarlo más de una vez de forma segura).
-- ============================================================================

-- 1. Limpiar posibles dorsales duplicados antes de activar el índice único
with ranked as (
  select
    id,
    row_number() over (
      partition by jersey_number
      order by (role = 'admin') desc, (status = 'approved') desc, created_at asc
    ) as rn
  from public.profiles
  where jersey_number is not null
    and status <> 'rejected'
)
update public.profiles p
set jersey_number = null
from ranked r
where p.id = r.id
  and r.rn > 1;

drop index if exists public.profiles_unique_active_jersey_idx;
create unique index profiles_unique_active_jersey_idx
  on public.profiles (jersey_number)
  where jersey_number is not null and status <> 'rejected';

-- 2. Actualizar handle_new_user para validar dorsal único al registrarse
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_is_first boolean;
  v_jersey integer;
begin
  select not exists (select 1 from public.profiles) into v_is_first;

  if (new.raw_user_meta_data ->> 'jersey_number') ~ '^[0-9]+$' then
    v_jersey := least(99, greatest(1, (new.raw_user_meta_data ->> 'jersey_number')::integer));
    if exists (
      select 1 from public.profiles
      where jersey_number = v_jersey
        and status <> 'rejected'
    ) then
      v_jersey := null;
    end if;
  else
    v_jersey := null;
  end if;

  insert into public.profiles (
    id,
    email,
    gamertag,
    full_name,
    role,
    status,
    primary_position,
    jersey_number
  )
  values (
    new.id,
    new.email,
    coalesce(nullif(trim(new.raw_user_meta_data ->> 'gamertag'), ''), split_part(new.email, '@', 1)),
    nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''),
    case when v_is_first then 'admin' else 'player' end,
    case when v_is_first then 'approved' else 'pending' end,
    coalesce(nullif(trim(new.raw_user_meta_data ->> 'primary_position'), ''), 'MC'),
    v_jersey
  )
  on conflict (id) do nothing;

  return new;
end;
$$;

-- 3. Función pública para consultar dorsales ocupados sin exponer datos privados
create or replace function public.get_taken_jerseys()
returns table (
  jersey_number integer,
  owner_id uuid,
  owner_gamertag text
)
language sql
stable
security definer
set search_path = public
as $$
  select p.jersey_number, p.id as owner_id, p.gamertag as owner_gamertag
  from public.profiles p
  where p.jersey_number is not null
    and p.status <> 'rejected'
  order by p.jersey_number asc;
$$;

grant execute on function public.get_taken_jerseys() to anon, authenticated;

-- 4. Tabla privada (solo Admin) para integración de Discord Webhooks (3 canales)
create table if not exists public.club_integrations (
  id integer primary key default 1 check (id = 1),
  discord_webhook_url text,
  webhook_matches_url text,
  webhook_results_url text,
  webhook_lineups_url text,
  notify_on_match boolean not null default true,
  notify_on_result boolean not null default true,
  notify_on_lineup boolean not null default true,
  updated_at timestamptz not null default now()
);

alter table public.club_integrations add column if not exists webhook_matches_url text;
alter table public.club_integrations add column if not exists webhook_results_url text;
alter table public.club_integrations add column if not exists webhook_lineups_url text;
alter table public.club_integrations add column if not exists webhook_staff_url text;
alter table public.club_integrations add column if not exists notify_on_staff boolean not null default true;

-- 5. Disciplina y Notas de Jugadores (Público o Privado)
alter table public.profiles
  add column if not exists disciplinary_status text not null default 'ok'
  check (disciplinary_status in ('ok', 'watch', 'sanctioned'));

alter table public.profiles
  add column if not exists disciplinary_visibility text not null default 'private'
  check (disciplinary_visibility in ('private', 'public'));

create table if not exists public.player_notes (
  id uuid primary key default gen_random_uuid(),
  player_id uuid not null references public.profiles(id) on delete cascade,
  author_id uuid references public.profiles(id) on delete set null,
  match_id uuid references public.matches(id) on delete set null,
  note_type text not null default 'note' check (note_type in ('note', 'warning', 'absence', 'inactivity', 'praise')),
  content text not null,
  visibility text not null default 'private' check (visibility in ('private', 'public')),
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

alter table public.player_notes enable row level security;

drop policy if exists "Admins can manage player_notes" on public.player_notes;
create policy "Admins can manage player_notes"
  on public.player_notes for all
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "Players can read own public notes" on public.player_notes;
create policy "Players can read own public notes"
  on public.player_notes for select
  using (auth.uid() = player_id and visibility = 'public');

drop trigger if exists trg_club_integrations_updated_at on public.club_integrations;
create trigger trg_club_integrations_updated_at
  before update on public.club_integrations
  for each row execute function public.set_updated_at();

insert into public.club_integrations (id) values (1) on conflict (id) do nothing;

alter table public.club_integrations enable row level security;

drop policy if exists "Admins can manage club_integrations" on public.club_integrations;
create policy "Admins can manage club_integrations"
  on public.club_integrations for all
  using (public.is_admin())
  with check (public.is_admin());

-- 5. Habilitar Supabase Realtime en todas las tablas públicas del club
do $$
declare
  tbl text;
  tables text[] := array[
    'profiles',
    'club_settings',
    'leagues',
    'matches',
    'match_player_stats',
    'trophies',
    'club_history',
    'media_gallery',
    'player_notes'
  ];
begin
  foreach tbl in array tables loop
    begin
      execute format('alter publication supabase_realtime add table public.%I', tbl);
    exception
      when duplicate_object then null;
      when undefined_object then null;
    end;
  end loop;
end $$;
