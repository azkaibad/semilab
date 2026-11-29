-- SemiLab accounts: per-user learning progress and class timetable.
--
-- Run once in the Supabase dashboard (SQL Editor → New query → paste → Run),
-- or with the CLI: `supabase db push`.
--
-- Security model: the site is static, so the browser talks to this database
-- directly with the public (publishable) key. Row Level Security is what keeps
-- one learner's rows away from everybody else:
--   * the `anon` role (not signed in) gets no access at all;
--   * the `authenticated` role can only see and change rows whose user_id is
--     its own auth.uid().
-- `npm run check:rls` verifies the anon part from outside.

-- ---------- progress ----------

create table if not exists public.progress (
  user_id uuid primary key references auth.users (id) on delete cascade default auth.uid(),
  -- Same shape as ProgressData in src/lib/progress-model.ts.
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  constraint progress_data_is_object check (jsonb_typeof(data) = 'object'),
  constraint progress_data_size check (pg_column_size(data) < 200000)
);

-- ---------- timetable ----------

create table if not exists public.schedules (
  user_id uuid primary key references auth.users (id) on delete cascade default auth.uid(),
  -- Same shape as src/content/jadwal.yaml (type Schedule in src/lib/schedule.ts).
  data jsonb not null,
  updated_at timestamptz not null default now(),
  constraint schedules_data_is_object check (jsonb_typeof(data) = 'object'),
  constraint schedules_data_size check (pg_column_size(data) < 100000)
);

-- ---------- updated_at ----------

create or replace function public.touch_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists progress_touch on public.progress;
create trigger progress_touch before update on public.progress
  for each row execute function public.touch_updated_at();

drop trigger if exists schedules_touch on public.schedules;
create trigger schedules_touch before update on public.schedules
  for each row execute function public.touch_updated_at();

-- ---------- row level security ----------

alter table public.progress enable row level security;
alter table public.schedules enable row level security;

-- Nobody who is not signed in may touch these tables.
revoke all on table public.progress from anon, authenticated;
revoke all on table public.schedules from anon, authenticated;
grant select, insert, update, delete on table public.progress to authenticated;
grant select, insert, update, delete on table public.schedules to authenticated;

drop policy if exists "own progress: read" on public.progress;
drop policy if exists "own progress: insert" on public.progress;
drop policy if exists "own progress: update" on public.progress;
drop policy if exists "own progress: delete" on public.progress;

create policy "own progress: read" on public.progress
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "own progress: insert" on public.progress
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "own progress: update" on public.progress
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
create policy "own progress: delete" on public.progress
  for delete to authenticated using ((select auth.uid()) = user_id);

drop policy if exists "own schedule: read" on public.schedules;
drop policy if exists "own schedule: insert" on public.schedules;
drop policy if exists "own schedule: update" on public.schedules;
drop policy if exists "own schedule: delete" on public.schedules;

create policy "own schedule: read" on public.schedules
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "own schedule: insert" on public.schedules
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "own schedule: update" on public.schedules
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
create policy "own schedule: delete" on public.schedules
  for delete to authenticated using ((select auth.uid()) = user_id);
