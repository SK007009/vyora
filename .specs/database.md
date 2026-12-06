# VYORA — Supabase Database Schema & RLS (`database.md`)

Run this SQL as your initial migration (`supabase/migrations/0001_initial_schema.sql`) in the Supabase SQL Editor or via Supabase CLI.

```sql
-- Enable required extensions
create extension if not exists pgcrypto;

-- ==========================================
-- 1. UTILITY TRIGGERS
-- ==========================================
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ==========================================
-- 2. TABLES
-- ==========================================

-- User Profiles (1:1 with auth.users)
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default '',
  timezone text not null default 'UTC',
  week_starts_on smallint not null default 1 check (week_starts_on in (0, 1)),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Task Categories
create table public.categories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (char_length(trim(name)) between 1 and 40),
  color text not null default '#8B5CF6',
  created_at timestamptz not null default now(),
  unique (user_id, name)
);

-- Tasks
create table public.tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  category_id uuid references public.categories(id) on delete set null,
  title text not null check (char_length(trim(title)) between 1 and 200),
  description text not null default '',
  status text not null default 'todo' check (status in ('todo', 'done')),
  priority text not null default 'medium' check (priority in ('low', 'medium', 'high')),
  due_date date,
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (
    (status = 'done' and completed_at is not null) or
    (status = 'todo' and completed_at is null)
  )
);

-- Time Blocks (Daily & Weekly Agenda)
create table public.time_blocks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  task_id uuid references public.tasks(id) on delete set null,
  title text not null check (char_length(trim(title)) between 1 and 200),
  start_at timestamptz not null,
  end_at timestamptz not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (end_at > start_at),
  check (extract(epoch from (end_at - start_at)) >= 900)
);

-- Habits
create table public.habits (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (char_length(trim(title)) between 1 and 100),
  frequency_type text not null default 'daily' check (frequency_type in ('daily', 'weekdays')),
  scheduled_days smallint[] not null default '{1,2,3,4,5,6,7}',
  archived boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (cardinality(scheduled_days) >= 1)
);

-- Habit Completion Logs (Local Calendar Date)
create table public.habit_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  habit_id uuid not null references public.habits(id) on delete cascade,
  log_date date not null,
  completed_at timestamptz not null default now(),
  unique (habit_id, log_date)
);

-- Lightweight MVP Analytics Events
create table public.analytics_events (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  event_name text not null,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- ==========================================
-- 3. INDEXES
-- ==========================================
create index idx_tasks_user_status_due on public.tasks (user_id, status, due_date);
create index idx_time_blocks_user_range on public.time_blocks (user_id, start_at, end_at);
create index idx_habits_user_active on public.habits (user_id, archived);
create index idx_habit_logs_user_date on public.habit_logs (user_id, log_date desc);

-- ==========================================
-- 4. TRIGGERS
-- ==========================================
create trigger trg_profiles_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();

create trigger trg_tasks_updated_at before update on public.tasks
  for each row execute function public.set_updated_at();

create trigger trg_time_blocks_updated_at before update on public.time_blocks
  for each row execute function public.set_updated_at();

create trigger trg_habits_updated_at before update on public.habits
  for each row execute function public.set_updated_at();

-- Auto-create profile row on new auth signup
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, coalesce(new.raw_user_meta_data->>'display_name', ''));
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ==========================================
-- 5. ROW LEVEL SECURITY (RLS)
-- ==========================================
alter table public.profiles enable row level security;
alter table public.categories enable row level security;
alter table public.tasks enable row level security;
alter table public.time_blocks enable row level security;
alter table public.habits enable row level security;
alter table public.habit_logs enable row level security;
alter table public.analytics_events enable row level security;

-- Profiles
create policy "profiles_select_own" on public.profiles for select using (auth.uid() = id);
create policy "profiles_update_own" on public.profiles for update using (auth.uid() = id) with check (auth.uid() = id);

-- Categories
create policy "categories_all_own" on public.categories for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Tasks (with cross-tenant category guard)
create policy "tasks_select_own" on public.tasks for select using (auth.uid() = user_id);
create policy "tasks_delete_own" on public.tasks for delete using (auth.uid() = user_id);
create policy "tasks_insert_own" on public.tasks for insert with check (
  auth.uid() = user_id and (
    category_id is null or exists (
      select 1 from public.categories c where c.id = category_id and c.user_id = auth.uid()
    )
  )
);
create policy "tasks_update_own" on public.tasks for update
  using (auth.uid() = user_id)
  with check (
    auth.uid() = user_id and (
      category_id is null or exists (
        select 1 from public.categories c where c.id = category_id and c.user_id = auth.uid()
      )
    )
  );

-- Time Blocks (with cross-tenant task guard)
create policy "time_blocks_select_own" on public.time_blocks for select using (auth.uid() = user_id);
create policy "time_blocks_delete_own" on public.time_blocks for delete using (auth.uid() = user_id);
create policy "time_blocks_insert_own" on public.time_blocks for insert with check (
  auth.uid() = user_id and (
    task_id is null or exists (
      select 1 from public.tasks t where t.id = task_id and t.user_id = auth.uid()
    )
  )
);
create policy "time_blocks_update_own" on public.time_blocks for update
  using (auth.uid() = user_id)
  with check (
    auth.uid() = user_id and (
      task_id is null or exists (
        select 1 from public.tasks t where t.id = task_id and t.user_id = auth.uid()
      )
    )
  );

-- Habits
create policy "habits_all_own" on public.habits for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Habit Logs (with cross-tenant habit guard)
create policy "habit_logs_select_own" on public.habit_logs for select using (auth.uid() = user_id);
create policy "habit_logs_delete_own" on public.habit_logs for delete using (auth.uid() = user_id);
create policy "habit_logs_insert_own" on public.habit_logs for insert with check (
  auth.uid() = user_id and exists (
    select 1 from public.habits h where h.id = habit_id and h.user_id = auth.uid()
  )
);

-- Analytics Events (append + read own only)
create policy "analytics_select_own" on public.analytics_events for select using (auth.uid() = user_id);
create policy "analytics_insert_own" on public.analytics_events for insert with check (auth.uid() = user_id);

-- ==========================================
-- 6. REALTIME PUBLICATION
-- ==========================================
alter publication supabase_realtime add table public.tasks;
alter publication supabase_realtime add table public.time_blocks;
alter publication supabase_realtime add table public.habits;
alter publication supabase_realtime add table public.habit_logs;
```