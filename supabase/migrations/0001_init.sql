-- ============================================================================
--  Компьютерная азбука. Итоги — схема базы данных Supabase
--  Выполните этот файл целиком в Supabase → SQL Editor → New query → Run.
-- ============================================================================

-- ---------------------------------------------------------------------------
-- 1. Профили пользователей (дополняет auth.users)
-- ---------------------------------------------------------------------------
create table if not exists public.profiles (
  id         uuid primary key references auth.users (id) on delete cascade,
  email      text not null default '',
  created_at timestamptz not null default now()
);

comment on table public.profiles is 'Профиль пользователя: email и дата регистрации';

-- ---------------------------------------------------------------------------
-- 2. Статистика по периодам обучения
-- ---------------------------------------------------------------------------
create table if not exists public.statistics (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null default auth.uid() references auth.users (id) on delete cascade,
  year          integer not null,
  start_date    date not null,
  end_date      date not null,
  users_count   integer not null,
  visits_count  integer not null,
  lessons_count integer not null,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  constraint statistics_year_range check (year between 1900 and 2999),
  constraint statistics_counts_non_negative check (
    users_count >= 0 and visits_count >= 0 and lessons_count >= 0
  ),
  constraint statistics_period_order check (end_date >= start_date),
  constraint statistics_year_matches_start check (year = extract(year from start_date)::int)
);

comment on table public.statistics is 'Статистические показатели программы по периодам обучения';

create index if not exists statistics_user_year_idx
  on public.statistics (user_id, year desc, start_date desc);

-- ---------------------------------------------------------------------------
-- 3. Автоматическое обновление updated_at
-- ---------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists statistics_set_updated_at on public.statistics;
create trigger statistics_set_updated_at
  before update on public.statistics
  for each row
  execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- 4. Профиль создаётся автоматически при регистрации
-- ---------------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, created_at)
  values (new.id, coalesce(new.email, ''), coalesce(new.created_at, now()))
  on conflict (id) do update set email = excluded.email;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row
  execute function public.handle_new_user();

create or replace function public.handle_user_email_update()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.profiles set email = coalesce(new.email, profiles.email) where id = new.id;
  return new;
end;
$$;

drop trigger if exists on_auth_user_updated on auth.users;
create trigger on_auth_user_updated
  after update of email on auth.users
  for each row
  execute function public.handle_user_email_update();

-- Заполняем профили для уже существующих пользователей (если они есть)
insert into public.profiles (id, email, created_at)
select id, coalesce(email, ''), coalesce(created_at, now())
from auth.users
on conflict (id) do nothing;

-- ---------------------------------------------------------------------------
-- 5. Row Level Security — каждый видит только свои данные
-- ---------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.statistics enable row level security;

drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own"
  on public.profiles for select
  to authenticated
  using ((select auth.uid()) = id);

drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own"
  on public.profiles for insert
  to authenticated
  with check ((select auth.uid()) = id);

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own"
  on public.profiles for update
  to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

drop policy if exists "statistics_select_own" on public.statistics;
create policy "statistics_select_own"
  on public.statistics for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "statistics_insert_own" on public.statistics;
create policy "statistics_insert_own"
  on public.statistics for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "statistics_update_own" on public.statistics;
create policy "statistics_update_own"
  on public.statistics for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "statistics_delete_own" on public.statistics;
create policy "statistics_delete_own"
  on public.statistics for delete
  to authenticated
  using ((select auth.uid()) = user_id);

-- ---------------------------------------------------------------------------
-- 6. Права доступа для роли authenticated (anon не имеет доступа к таблицам)
-- ---------------------------------------------------------------------------
revoke all on public.statistics from anon;
revoke all on public.profiles from anon;

grant select, insert, update, delete on public.statistics to authenticated;
grant select, insert, update on public.profiles to authenticated;
