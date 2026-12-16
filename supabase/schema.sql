-- ============================================================================
-- InterXI FC · Milano Eternal — Supabase Schema + RLS + Security Triggers
-- ============================================================================
-- Run this script in the Supabase SQL Editor.
-- All application data is stored strictly in Supabase PostgreSQL,
-- while images and videos are hosted in Cloudinary (referenced by URL/public_id).
-- ============================================================================

create extension if not exists "pgcrypto";

-- ----------------------------------------------------------------------------
-- 1. Helper updated_at trigger function
-- ----------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ----------------------------------------------------------------------------
-- 2. Profiles (Linked 1:1 with auth.users)
-- ----------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  gamertag text not null,
  full_name text,
  role text not null default 'player' check (role in ('admin', 'player')),
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  jersey_number integer check (jersey_number is null or (jersey_number >= 1 and jersey_number <= 99)),
  primary_position text not null default 'MC',
  secondary_position text,
  nationality text default 'Internacional',
  preferred_foot text default 'Derecho' check (preferred_foot in ('Derecho', 'Izquierdo', 'Ambidiestro')),
  bio text,
  avatar_url text,
  avatar_public_id text,
  is_captain boolean not null default false,
  disciplinary_status text not null default 'ok' check (disciplinary_status in ('ok', 'watch', 'sanctioned')),
  disciplinary_visibility text not null default 'private' check (disciplinary_visibility in ('private', 'public')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

drop index if exists public.profiles_unique_active_jersey_idx;
create unique index profiles_unique_active_jersey_idx
  on public.profiles (jersey_number)
  where jersey_number is not null and status <> 'rejected';

-- Auto-create profile when a user registers via Supabase Auth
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

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Helper role checks (SECURITY DEFINER avoids infinite recursion in RLS)
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles
    where id = auth.uid()
      and role = 'admin'
      and status = 'approved'
  );
$$;

create or replace function public.is_approved_player()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles
    where id = auth.uid()
      and status = 'approved'
  );
$$;

-- Prevent non-admin users from escalating role/status via profile self-updates
create or replace function public.protect_profile_privileged_fields()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_admin() then
    new.role := old.role;
    new.status := old.status;
    new.is_captain := old.is_captain;
    new.email := old.email;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_protect_profile_fields on public.profiles;
create trigger trg_protect_profile_fields
  before update on public.profiles
  for each row execute function public.protect_profile_privileged_fields();

-- ----------------------------------------------------------------------------
-- 3. Club Settings (Singleton)
-- ----------------------------------------------------------------------------
create table if not exists public.club_settings (
  id integer primary key default 1 check (id = 1),
  club_name text not null default 'InterXI FC',
  tagline text not null default 'Milano Eternal · La Serpiente Azul',
  founded_year integer not null default 2023,
  manifesto text not null default 'Nacidos bajo el estandarte de la Serpiente Azul. Disciplina táctica, juego vertical y gloria eterna en Clubes Pro.',
  banner_url text,
  updated_at timestamptz not null default now()
);

insert into public.club_settings (id) values (1) on conflict (id) do nothing;

-- ----------------------------------------------------------------------------
-- 4. Leagues / Competitions
-- ----------------------------------------------------------------------------
create table if not exists public.leagues (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  short_name text,
  season text not null default 'Temporada 2026',
  division text,
  status text not null default 'active' check (status in ('active', 'completed', 'upcoming')),
  current_position integer,
  played integer not null default 0,
  won integer not null default 0,
  drawn integer not null default 0,
  lost integer not null default 0,
  points integer not null default 0,
  logo_url text,
  logo_public_id text,
  description text,
  created_at timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- 5. Matches (Scheduled / Live / Finished)
-- ----------------------------------------------------------------------------
create table if not exists public.matches (
  id uuid primary key default gen_random_uuid(),
  league_id uuid references public.leagues(id) on delete set null,
  opponent_name text not null,
  opponent_short text,
  opponent_logo_url text,
  opponent_logo_public_id text,
  is_home boolean not null default true,
  scheduled_at timestamptz not null,
  status text not null default 'scheduled' check (status in ('scheduled', 'live', 'finished', 'postponed')),
  is_locked boolean not null default false,
  interxi_score integer not null default 0,
  opponent_score integer not null default 0,
  formation text not null default '4-3-3',
  venue text default 'San Siro Cyber Arena · EA FC Clubs',
  possession integer check (possession is null or (possession >= 0 and possession <= 100)),
  team_shots integer default 0,
  team_shots_on_target integer default 0,
  team_pass_accuracy numeric(5,2) default 0,
  team_tackles integer default 0,
  team_xg numeric(5,2) default 0,
  opponent_possession integer check (opponent_possession is null or (opponent_possession >= 0 and opponent_possession <= 100)),
  opponent_shots integer default 0,
  opponent_shots_on_target integer default 0,
  opponent_pass_accuracy numeric(5,2) default 0,
  opponent_tackles integer default 0,
  opponent_xg numeric(5,2) default 0,
  highlights_video_url text,
  highlights_public_id text,
  summary text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_matches_updated_at on public.matches;
create trigger trg_matches_updated_at
  before update on public.matches
  for each row execute function public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 6. Match Player Stats (Lineup assignment + Per-player self-reporting)
-- ----------------------------------------------------------------------------
create table if not exists public.match_player_stats (
  id uuid primary key default gen_random_uuid(),
  match_id uuid not null references public.matches(id) on delete cascade,
  player_id uuid not null references public.profiles(id) on delete cascade,
  lineup_role text not null default 'starter' check (lineup_role in ('starter', 'sub')),
  pitch_position text not null default 'MC',
  pitch_x numeric(5,2) not null default 50,
  pitch_y numeric(5,2) not null default 50,
  minutes_played integer not null default 90 check (minutes_played >= 0 and minutes_played <= 130),
  rating numeric(3,1) check (rating is null or (rating >= 0 and rating <= 10)),
  goals integer not null default 0 check (goals >= 0),
  assists integer not null default 0 check (assists >= 0),
  shots integer not null default 0 check (shots >= 0),
  shots_on_target integer not null default 0 check (shots_on_target >= 0),
  passes_completed integer not null default 0 check (passes_completed >= 0),
  passes_attempted integer not null default 0 check (passes_attempted >= 0),
  pass_accuracy numeric(5,2) not null default 0 check (pass_accuracy >= 0 and pass_accuracy <= 100),
  dribbles integer not null default 0 check (dribbles >= 0),
  tackles integer not null default 0 check (tackles >= 0),
  interceptions integer not null default 0 check (interceptions >= 0),
  saves integer not null default 0 check (saves >= 0),
  yellow_cards integer not null default 0 check (yellow_cards >= 0 and yellow_cards <= 2),
  red_cards integer not null default 0 check (red_cards >= 0 and red_cards <= 1),
  is_mvp boolean not null default false,
  evidence_url text,
  evidence_public_id text,
  submitted_by_player boolean not null default false,
  player_updated_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (match_id, player_id)
);

drop trigger if exists trg_match_player_stats_updated_at on public.match_player_stats;
create trigger trg_match_player_stats_updated_at
  before update on public.match_player_stats
  for each row execute function public.set_updated_at();

-- Enforce that non-admin players can ONLY update their own performance stats
-- (never lineup assignment, match_id, or player_id)
create or replace function public.enforce_player_stat_restrictions()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_match_status text;
  v_match_locked boolean;
begin
  if not public.is_admin() then
    select status, is_locked
      into v_match_status, v_match_locked
      from public.matches
      where id = old.match_id;

    if v_match_status <> 'finished' or v_match_locked then
      raise exception 'Solo puedes editar tus estadísticas cuando el partido ha finalizado y no está bloqueado por el Admin.';
    end if;

    new.match_id := old.match_id;
    new.player_id := old.player_id;
    new.lineup_role := old.lineup_role;
    new.pitch_position := old.pitch_position;
    new.pitch_x := old.pitch_x;
    new.pitch_y := old.pitch_y;
    new.submitted_by_player := true;
    new.player_updated_at := now();
  end if;

  -- Keep pass_accuracy synchronized when attempts > 0 and accuracy wasn't manually provided
  if new.passes_attempted > 0 and (new.pass_accuracy = 0 or new.pass_accuracy is null) then
    new.pass_accuracy := round((new.passes_completed::numeric / new.passes_attempted::numeric) * 100, 2);
  end if;

  return new;
end;
$$;

drop trigger if exists trg_enforce_player_stat_restrictions on public.match_player_stats;
create trigger trg_enforce_player_stat_restrictions
  before update on public.match_player_stats
  for each row execute function public.enforce_player_stat_restrictions();

-- ----------------------------------------------------------------------------
-- 7. Trophies
-- ----------------------------------------------------------------------------
create table if not exists public.trophies (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  competition text not null,
  season text not null,
  awarded_date date,
  description text,
  image_url text,
  image_public_id text,
  tier text not null default 'gold' check (tier in ('gold', 'silver', 'special')),
  created_at timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- 8. Club History Timeline
-- ----------------------------------------------------------------------------
create table if not exists public.club_history (
  id uuid primary key default gen_random_uuid(),
  era_label text not null,
  event_date date,
  title text not null,
  description text not null,
  highlight_stat text,
  media_url text,
  media_type text not null default 'image' check (media_type in ('image', 'video')),
  media_public_id text,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- 9. Media Gallery (Photos + Videos via Cloudinary)
-- ----------------------------------------------------------------------------
create table if not exists public.media_gallery (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  caption text,
  category text not null default 'matchday' check (category in ('matchday', 'trophies', 'highlights', 'squad', 'club')),
  media_type text not null default 'image' check (media_type in ('image', 'video')),
  url text not null,
  thumbnail_url text,
  public_id text not null,
  match_id uuid references public.matches(id) on delete set null,
  uploaded_by uuid references public.profiles(id) on delete set null,
  featured boolean not null default false,
  created_at timestamptz not null default now()
);

-- ============================================================================
-- 10. Row-Level Security (RLS) Policies
-- ============================================================================
alter table public.profiles enable row level security;
alter table public.club_settings enable row level security;
alter table public.leagues enable row level security;
alter table public.matches enable row level security;
alter table public.match_player_stats enable row level security;
alter table public.trophies enable row level security;
alter table public.club_history enable row level security;
alter table public.media_gallery enable row level security;

-- PROFILES
drop policy if exists "Public can view approved profiles" on public.profiles;
create policy "Public can view approved profiles"
  on public.profiles for select
  using (status = 'approved' or auth.uid() = id or public.is_admin());

drop policy if exists "Users can update own profile" on public.profiles;
create policy "Users can update own profile"
  on public.profiles for update
  using (auth.uid() = id or public.is_admin())
  with check (auth.uid() = id or public.is_admin());

drop policy if exists "Admins can insert profiles" on public.profiles;
create policy "Admins can insert profiles"
  on public.profiles for insert
  with check (public.is_admin() or auth.uid() = id);

drop policy if exists "Admins can delete profiles" on public.profiles;
create policy "Admins can delete profiles"
  on public.profiles for delete
  using (public.is_admin());

-- CLUB SETTINGS
drop policy if exists "Public can read club_settings" on public.club_settings;
create policy "Public can read club_settings"
  on public.club_settings for select using (true);

drop policy if exists "Admins can manage club_settings" on public.club_settings;
create policy "Admins can manage club_settings"
  on public.club_settings for all
  using (public.is_admin())
  with check (public.is_admin());

-- LEAGUES
drop policy if exists "Public can read leagues" on public.leagues;
create policy "Public can read leagues"
  on public.leagues for select using (true);

drop policy if exists "Admins can manage leagues" on public.leagues;
create policy "Admins can manage leagues"
  on public.leagues for all
  using (public.is_admin())
  with check (public.is_admin());

-- MATCHES
drop policy if exists "Public can read matches" on public.matches;
create policy "Public can read matches"
  on public.matches for select using (true);

drop policy if exists "Admins can manage matches" on public.matches;
create policy "Admins can manage matches"
  on public.matches for all
  using (public.is_admin())
  with check (public.is_admin());

-- MATCH PLAYER STATS (THE CORE SECURITY RULE)
drop policy if exists "Public can read match_player_stats" on public.match_player_stats;
create policy "Public can read match_player_stats"
  on public.match_player_stats for select using (true);

drop policy if exists "Admins can insert match_player_stats" on public.match_player_stats;
create policy "Admins can insert match_player_stats"
  on public.match_player_stats for insert
  with check (public.is_admin());

drop policy if exists "Admins can delete match_player_stats" on public.match_player_stats;
create policy "Admins can delete match_player_stats"
  on public.match_player_stats for delete
  using (public.is_admin());

drop policy if exists "Admin or assigned approved player can update own stats" on public.match_player_stats;
create policy "Admin or assigned approved player can update own stats"
  on public.match_player_stats for update
  using (
    public.is_admin()
    or (
      public.is_approved_player()
      and player_id = auth.uid()
      and exists (
        select 1 from public.matches m
        where m.id = match_player_stats.match_id
          and m.status = 'finished'
          and m.is_locked = false
      )
    )
  )
  with check (
    public.is_admin()
    or (
      public.is_approved_player()
      and player_id = auth.uid()
      and exists (
        select 1 from public.matches m
        where m.id = match_player_stats.match_id
          and m.status = 'finished'
          and m.is_locked = false
      )
    )
  );

-- TROPHIES
drop policy if exists "Public can read trophies" on public.trophies;
create policy "Public can read trophies"
  on public.trophies for select using (true);

drop policy if exists "Admins can manage trophies" on public.trophies;
create policy "Admins can manage trophies"
  on public.trophies for all
  using (public.is_admin())
  with check (public.is_admin());

-- CLUB HISTORY
drop policy if exists "Public can read club_history" on public.club_history;
create policy "Public can read club_history"
  on public.club_history for select using (true);

drop policy if exists "Admins can manage club_history" on public.club_history;
create policy "Admins can manage club_history"
  on public.club_history for all
  using (public.is_admin())
  with check (public.is_admin());

-- MEDIA GALLERY
drop policy if exists "Public can read media_gallery" on public.media_gallery;
create policy "Public can read media_gallery"
  on public.media_gallery for select using (true);

drop policy if exists "Approved players and admins can upload media" on public.media_gallery;
create policy "Approved players and admins can upload media"
  on public.media_gallery for insert
  with check (public.is_admin() or public.is_approved_player());

drop policy if exists "Admins or uploader can update/delete media" on public.media_gallery;
create policy "Admins or uploader can update/delete media"
  on public.media_gallery for delete
  using (public.is_admin() or uploaded_by = auth.uid());

drop policy if exists "Admins can update media" on public.media_gallery;
create policy "Admins can update media"
  on public.media_gallery for update
  using (public.is_admin())
  with check (public.is_admin());

-- ----------------------------------------------------------------------------
-- 11. Club Integrations (Admin-only Discord Webhook settings)
-- ----------------------------------------------------------------------------
create table if not exists public.club_integrations (
  id integer primary key default 1 check (id = 1),
  discord_webhook_url text,
  webhook_matches_url text,
  webhook_results_url text,
  webhook_lineups_url text,
  webhook_staff_url text,
  notify_on_match boolean not null default true,
  notify_on_result boolean not null default true,
  notify_on_lineup boolean not null default true,
  notify_on_staff boolean not null default true,
  updated_at timestamptz not null default now()
);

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

-- ----------------------------------------------------------------------------
-- 13. Player Notes & Discipline
-- ----------------------------------------------------------------------------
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

-- ----------------------------------------------------------------------------
-- 14. Realtime Publication
-- ----------------------------------------------------------------------------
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
