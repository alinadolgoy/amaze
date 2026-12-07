-- Run this in your Supabase SQL Editor to create tables and RLS policies
-- for Projects, Singularity Tasks, Focus Planner, and User Preferences.

-- 1. Projects
create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  description text,
  github_url text,
  status text not null default 'planning',
  deployment jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists projects_user_created_idx
  on public.projects (user_id, created_at asc);

alter table public.projects enable row level security;

create policy "Users can view their own projects"
  on public.projects for select using (auth.uid() = user_id);
create policy "Users can insert their own projects"
  on public.projects for insert with check (auth.uid() = user_id);
create policy "Users can update their own projects"
  on public.projects for update using (auth.uid() = user_id);
create policy "Users can delete their own projects"
  on public.projects for delete using (auth.uid() = user_id);

-- 2. Singularity Tasks
create table if not exists public.singularity_tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  text text not null,
  completed boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists singularity_tasks_user_created_idx
  on public.singularity_tasks (user_id, created_at desc);

alter table public.singularity_tasks enable row level security;

create policy "Users can view their own singularity tasks"
  on public.singularity_tasks for select using (auth.uid() = user_id);
create policy "Users can insert their own singularity tasks"
  on public.singularity_tasks for insert with check (auth.uid() = user_id);
create policy "Users can update their own singularity tasks"
  on public.singularity_tasks for update using (auth.uid() = user_id);
create policy "Users can delete their own singularity tasks"
  on public.singularity_tasks for delete using (auth.uid() = user_id);

-- 3. Focus Planner Cards
create table if not exists public.planner_cards (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  task text not null,
  duration integer not null default 25,
  time_left integer not null default 1500,
  is_completed boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists planner_cards_user_created_idx
  on public.planner_cards (user_id, created_at asc);

alter table public.planner_cards enable row level security;

create policy "Users can view their own planner cards"
  on public.planner_cards for select using (auth.uid() = user_id);
create policy "Users can insert their own planner cards"
  on public.planner_cards for insert with check (auth.uid() = user_id);
create policy "Users can update their own planner cards"
  on public.planner_cards for update using (auth.uid() = user_id);
create policy "Users can delete their own planner cards"
  on public.planner_cards for delete using (auth.uid() = user_id);

-- 4. User Preferences (theme, selected project, lift presets, planner notes)
create table if not exists public.user_preferences (
  user_id uuid primary key references auth.users(id) on delete cascade,
  theme text not null default 'dark',
  selected_project_id uuid references public.projects(id) on delete set null,
  lift_presets jsonb not null default '{}'::jsonb,
  planner_notes text not null default '',
  updated_at timestamptz not null default now()
);

alter table public.user_preferences enable row level security;

create policy "Users can view their own preferences"
  on public.user_preferences for select using (auth.uid() = user_id);
create policy "Users can insert their own preferences"
  on public.user_preferences for insert with check (auth.uid() = user_id);
create policy "Users can update their own preferences"
  on public.user_preferences for update using (auth.uid() = user_id);
