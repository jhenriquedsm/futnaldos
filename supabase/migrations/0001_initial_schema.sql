-- ============================================================================
-- FUTNALDOS — Initial PostgreSQL Schema, RLS Policies & RPC Functions
-- Execute no SQL Editor do seu projeto Supabase (ou via supabase db push)
-- ============================================================================

create extension if not exists pgcrypto;

-- 1. ENUMS -------------------------------------------------------------------
do $$ begin
  create type public.player_position as enum ('GOL', 'ZAG', 'MEI', 'ATA', 'CORINGA');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.team_role as enum ('admin', 'captain', 'player');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.match_mode as enum ('racha', 'adversario');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.match_status as enum ('scheduled', 'completed');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.voting_status as enum ('closed', 'open', 'finished');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.attendance_status as enum ('yes', 'maybe', 'no');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.match_side as enum ('A', 'B');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.vote_category as enum ('mvp', 'garcom', 'paredao', 'bagre');
exception when duplicate_object then null; end $$;

-- 2. TABLES ------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default 'Jogador',
  nickname text not null default 'Peladeiro',
  position public.player_position not null default 'MEI',
  avatar_config jsonb not null default '{"bg":"#1CB0F6","skin":"#F2C19B","hair":"#1E293B","shirt":"#58CC02","accessory":"none"}'::jsonb,
  onboarding_completed boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.teams (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(trim(name)) >= 2),
  crest_config jsonb not null default '{"primary":"#58CC02","accent":"#FFC800","icon":"⚽"}'::jsonb,
  schedule_label text not null default 'Toda Quarta · 20:00',
  invite_code text unique not null,
  bagre_voting_enabled boolean not null default true,
  created_by uuid not null references public.profiles(id) on delete restrict,
  created_at timestamptz not null default now()
);

create table if not exists public.team_members (
  id uuid primary key default gen_random_uuid(),
  team_id uuid not null references public.teams(id) on delete cascade,
  user_id uuid references public.profiles(id) on delete set null,
  role public.team_role not null default 'player',
  is_guest boolean not null default false,
  guest_name text,
  guest_position public.player_position default 'CORINGA',
  guest_avatar_config jsonb,
  joined_at timestamptz not null default now(),
  left_at timestamptz,
  constraint team_members_identity_check check (
    (is_guest = false and user_id is not null)
    or (is_guest = true and user_id is null and guest_name is not null and char_length(trim(guest_name)) >= 1)
  )
);

create unique index if not exists team_members_team_user_uidx
  on public.team_members (team_id, user_id)
  where user_id is not null;

create index if not exists team_members_team_active_idx
  on public.team_members (team_id)
  where left_at is null;

create table if not exists public.matches (
  id uuid primary key default gen_random_uuid(),
  team_id uuid not null references public.teams(id) on delete cascade,
  mode public.match_mode not null default 'racha',
  status public.match_status not null default 'scheduled',
  played_at timestamptz not null,
  location text not null default '',
  team_a_name text not null default 'Time Coletes',
  team_b_name text not null default 'Sem Colete',
  score_a int not null default 0 check (score_a >= 0),
  score_b int not null default 0 check (score_b >= 0),
  voting_status public.voting_status not null default 'closed',
  created_by uuid not null references public.profiles(id) on delete restrict,
  created_at timestamptz not null default now(),
  constraint matches_voting_requires_completed check (
    voting_status = 'closed' or status = 'completed'
  )
);

create index if not exists matches_team_played_idx
  on public.matches (team_id, played_at desc);

create table if not exists public.match_attendance (
  match_id uuid not null references public.matches(id) on delete cascade,
  member_id uuid not null references public.team_members(id) on delete restrict,
  status public.attendance_status not null default 'yes',
  assigned_side public.match_side,
  updated_at timestamptz not null default now(),
  primary key (match_id, member_id)
);

create table if not exists public.match_player_stats (
  id uuid primary key default gen_random_uuid(),
  match_id uuid not null references public.matches(id) on delete cascade,
  member_id uuid not null references public.team_members(id) on delete restrict,
  side public.match_side not null default 'A',
  goals int not null default 0 check (goals >= 0),
  assists int not null default 0 check (assists >= 0),
  own_goals int not null default 0 check (own_goals >= 0),
  saves int not null default 0 check (saves >= 0),
  clean_sheet boolean not null default false,
  unique (match_id, member_id)
);

create index if not exists match_player_stats_match_idx
  on public.match_player_stats (match_id);

create table if not exists public.match_votes (
  id uuid primary key default gen_random_uuid(),
  match_id uuid not null references public.matches(id) on delete cascade,
  voter_user_id uuid not null references public.profiles(id) on delete cascade,
  category public.vote_category not null,
  nominee_member_id uuid not null references public.team_members(id) on delete restrict,
  created_at timestamptz not null default now(),
  unique (match_id, voter_user_id, category)
);

create index if not exists match_votes_match_cat_idx
  on public.match_votes (match_id, category);

-- 3. AUTO PROFILE TRIGGER ON AUTH.USERS --------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_name text;
  v_nick text;
begin
  v_name := coalesce(
    nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''),
    nullif(trim(new.raw_user_meta_data ->> 'name'), ''),
    split_part(coalesce(new.email, 'jogador@futnaldos.app'), '@', 1)
  );
  v_nick := split_part(v_name, ' ', 1);

  insert into public.profiles (id, display_name, nickname)
  values (new.id, v_name, coalesce(nullif(v_nick, ''), 'Peladeiro'))
  on conflict (id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- 4. SECURITY DEFINER HELPERS (ACTIVE MEMBERS ONLY: left_at IS NULL) ---------
create or replace function public.is_team_member(p_team_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.team_members tm
    where tm.team_id = p_team_id
      and tm.user_id = auth.uid()
      and tm.left_at is null
  );
$$;

create or replace function public.is_team_manager(p_team_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.team_members tm
    where tm.team_id = p_team_id
      and tm.user_id = auth.uid()
      and tm.left_at is null
      and tm.role in ('admin', 'captain')
  );
$$;

create or replace function public.is_team_admin(p_team_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.team_members tm
    where tm.team_id = p_team_id
      and tm.user_id = auth.uid()
      and tm.left_at is null
      and tm.role = 'admin'
  );
$$;

create or replace function public.shares_team_with(p_other_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.team_members my_tm
    join public.team_members other_tm on other_tm.team_id = my_tm.team_id
    where my_tm.user_id = auth.uid()
      and my_tm.left_at is null
      and other_tm.user_id = p_other_user_id
  );
$$;

-- 5. RPC FUNCTIONS -----------------------------------------------------------
create or replace function public.generate_invite_code()
returns text
language plpgsql
as $$
declare
  v_chars text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  v_code text;
  v_i int;
begin
  loop
    v_code := 'FUT-';
    for v_i in 1..4 loop
      v_code := v_code || substr(v_chars, floor(random() * length(v_chars) + 1)::int, 1);
    end loop;
    exit when not exists (select 1 from public.teams where invite_code = v_code);
  end loop;
  return v_code;
end;
$$;

create or replace function public.create_team_with_admin(
  p_name text,
  p_schedule_label text default 'Toda Quarta · 20:00',
  p_crest_config jsonb default '{"primary":"#58CC02","accent":"#FFC800","icon":"⚽"}'::jsonb,
  p_bagre_enabled boolean default true
)
returns public.teams
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_team public.teams;
begin
  if v_user_id is null then
    raise exception 'Usuário não autenticado';
  end if;

  insert into public.teams (name, schedule_label, crest_config, invite_code, bagre_voting_enabled, created_by)
  values (
    trim(p_name),
    coalesce(nullif(trim(p_schedule_label), ''), 'Toda Quarta · 20:00'),
    coalesce(p_crest_config, '{"primary":"#58CC02","accent":"#FFC800","icon":"⚽"}'::jsonb),
    public.generate_invite_code(),
    coalesce(p_bagre_enabled, true),
    v_user_id
  )
  returning * into v_team;

  insert into public.team_members (team_id, user_id, role, is_guest)
  values (v_team.id, v_user_id, 'admin', false);

  return v_team;
end;
$$;

create or replace function public.get_team_preview_by_code(p_code text)
returns table (
  id uuid,
  name text,
  crest_config jsonb,
  schedule_label text,
  invite_code text,
  member_count bigint
)
language sql
stable
security definer
set search_path = public
as $$
  select
    t.id,
    t.name,
    t.crest_config,
    t.schedule_label,
    t.invite_code,
    (
      select count(*)
      from public.team_members tm
      where tm.team_id = t.id
        and tm.left_at is null
        and tm.is_guest = false
    ) as member_count
  from public.teams t
  where upper(t.invite_code) = upper(trim(p_code))
  limit 1;
$$;

create or replace function public.join_team_by_code(p_code text)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_team_id uuid;
begin
  if v_user_id is null then
    raise exception 'Usuário não autenticado';
  end if;

  select id into v_team_id
  from public.teams
  where upper(invite_code) = upper(trim(p_code))
  limit 1;

  if v_team_id is null then
    raise exception 'Código de convite não encontrado';
  end if;

  insert into public.team_members (team_id, user_id, role, is_guest, left_at)
  values (v_team_id, v_user_id, 'player', false, null)
  on conflict (team_id, user_id) where user_id is not null
  do update set left_at = null;

  return v_team_id;
end;
$$;

create or replace function public.leave_or_remove_member(p_team_id uuid, p_member_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_target public.team_members;
  v_admin_count int;
begin
  if v_user_id is null then
    raise exception 'Usuário não autenticado';
  end if;

  select * into v_target
  from public.team_members
  where id = p_member_id and team_id = p_team_id and left_at is null;

  if v_target.id is null then
    raise exception 'Membro não encontrado';
  end if;

  -- Apenas o próprio membro pode sair, ou um admin pode remover (e manager pode remover avulso)
  if v_target.user_id is distinct from v_user_id then
    if v_target.is_guest then
      if not public.is_team_manager(p_team_id) then
        raise exception 'Sem permissão para remover avulso';
      end if;
    else
      if not public.is_team_admin(p_team_id) then
        raise exception 'Apenas Admins podem remover membros';
      end if;
    end if;
  end if;

  if v_target.role = 'admin' then
    select count(*) into v_admin_count
    from public.team_members
    where team_id = p_team_id and role = 'admin' and left_at is null;

    if v_admin_count <= 1 then
      raise exception 'Promova outro jogador para Admin antes de sair do time';
    end if;
  end if;

  update public.team_members
  set left_at = now()
  where id = p_member_id;
end;
$$;

create or replace function public.get_team_vote_tallies(p_team_id uuid)
returns table (
  match_id uuid,
  category public.vote_category,
  nominee_member_id uuid,
  vote_count bigint
)
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if not public.is_team_member(p_team_id) then
    raise exception 'Acesso negado ao time';
  end if;

  return query
  select
    mv.match_id,
    mv.category,
    mv.nominee_member_id,
    count(*)::bigint as vote_count
  from public.match_votes mv
  join public.matches m on m.id = mv.match_id
  where m.team_id = p_team_id
  group by mv.match_id, mv.category, mv.nominee_member_id;
end;
$$;

-- 6. ROW LEVEL SECURITY (RLS) ------------------------------------------------
alter table public.profiles enable row level security;
alter table public.teams enable row level security;
alter table public.team_members enable row level security;
alter table public.matches enable row level security;
alter table public.match_attendance enable row level security;
alter table public.match_player_stats enable row level security;
alter table public.match_votes enable row level security;

-- profiles
create policy "profiles_select_self_or_teammate" on public.profiles
  for select using (id = auth.uid() or public.shares_team_with(id));

create policy "profiles_update_self" on public.profiles
  for update using (id = auth.uid()) with check (id = auth.uid());

-- teams
create policy "teams_select_member" on public.teams
  for select using (public.is_team_member(id));

create policy "teams_update_admin" on public.teams
  for update using (public.is_team_admin(id)) with check (public.is_team_admin(id));

create policy "teams_delete_admin" on public.teams
  for delete using (public.is_team_admin(id));

-- team_members
create policy "team_members_select_member" on public.team_members
  for select using (public.is_team_member(team_id));

create policy "team_members_insert_guest_manager" on public.team_members
  for insert with check (is_guest = true and public.is_team_manager(team_id));

create policy "team_members_update_role_admin" on public.team_members
  for update using (public.is_team_admin(team_id)) with check (public.is_team_admin(team_id));

-- matches
create policy "matches_select_member" on public.matches
  for select using (public.is_team_member(team_id));

create policy "matches_insert_manager" on public.matches
  for insert with check (public.is_team_manager(team_id) and created_by = auth.uid());

create policy "matches_update_manager" on public.matches
  for update using (public.is_team_manager(team_id)) with check (public.is_team_manager(team_id));

create policy "matches_delete_manager" on public.matches
  for delete using (public.is_team_manager(team_id));

-- match_attendance
create policy "match_attendance_select_member" on public.match_attendance
  for select using (
    exists (
      select 1 from public.matches m
      where m.id = match_id and public.is_team_member(m.team_id)
    )
  );

create policy "match_attendance_insert_self_or_manager" on public.match_attendance
  for insert with check (
    exists (
      select 1
      from public.matches m
      join public.team_members tm on tm.id = member_id and tm.team_id = m.team_id and tm.left_at is null
      where m.id = match_id
        and (
          public.is_team_manager(m.team_id)
          or (tm.user_id = auth.uid() and assigned_side is null)
        )
    )
  );

create policy "match_attendance_update_self_or_manager" on public.match_attendance
  for update using (
    exists (
      select 1
      from public.matches m
      join public.team_members tm on tm.id = member_id and tm.team_id = m.team_id and tm.left_at is null
      where m.id = match_id
        and (public.is_team_manager(m.team_id) or tm.user_id = auth.uid())
    )
  ) with check (
    exists (
      select 1
      from public.matches m
      join public.team_members tm on tm.id = member_id and tm.team_id = m.team_id and tm.left_at is null
      where m.id = match_id
        and (public.is_team_manager(m.team_id) or tm.user_id = auth.uid())
    )
  );

-- match_player_stats
create policy "match_player_stats_select_member" on public.match_player_stats
  for select using (
    exists (
      select 1 from public.matches m
      where m.id = match_id and public.is_team_member(m.team_id)
    )
  );

create policy "match_player_stats_manage_manager" on public.match_player_stats
  for all using (
    exists (
      select 1 from public.matches m
      where m.id = match_id and public.is_team_manager(m.team_id)
    )
  ) with check (
    exists (
      select 1 from public.matches m
      where m.id = match_id and public.is_team_manager(m.team_id)
    )
  );

-- match_votes (ANONYMOUS BALLOTS: SELECT own votes ONLY; tallies come from get_team_vote_tallies RPC)
create policy "match_votes_select_own" on public.match_votes
  for select using (voter_user_id = auth.uid());

create policy "match_votes_insert_eligible" on public.match_votes
  for insert with check (
    voter_user_id = auth.uid()
    and exists (
      select 1
      from public.matches m
      join public.teams t on t.id = m.team_id
      join public.match_player_stats mps on mps.match_id = m.id and mps.member_id = nominee_member_id
      join public.team_members nom on nom.id = nominee_member_id
      where m.id = match_id
        and m.status = 'completed'
        and m.voting_status = 'open'
        and public.is_team_member(m.team_id)
        and (category <> 'bagre' or t.bagre_voting_enabled = true)
        and (category = 'bagre' or nom.user_id is distinct from auth.uid())
    )
  );

create policy "match_votes_update_eligible" on public.match_votes
  for update using (
    voter_user_id = auth.uid()
    and exists (
      select 1 from public.matches m
      where m.id = match_id and m.status = 'completed' and m.voting_status = 'open'
    )
  ) with check (
    voter_user_id = auth.uid()
    and exists (
      select 1
      from public.matches m
      join public.teams t on t.id = m.team_id
      join public.match_player_stats mps on mps.match_id = m.id and mps.member_id = nominee_member_id
      join public.team_members nom on nom.id = nominee_member_id
      where m.id = match_id
        and m.status = 'completed'
        and m.voting_status = 'open'
        and public.is_team_member(m.team_id)
        and (category <> 'bagre' or t.bagre_voting_enabled = true)
        and (category = 'bagre' or nom.user_id is distinct from auth.uid())
    )
  );

grant execute on function public.create_team_with_admin(text, text, jsonb, boolean) to authenticated;
grant execute on function public.get_team_preview_by_code(text) to anon, authenticated;
grant execute on function public.join_team_by_code(text) to authenticated;
grant execute on function public.leave_or_remove_member(uuid, uuid) to authenticated;
grant execute on function public.get_team_vote_tallies(uuid) to authenticated;
