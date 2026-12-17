-- Run this in your Supabase SQL Editor to create tables and RLS policies
-- for Audio Library accounts/sources and audiobooks.

-- 1. Audio Accounts / Sources (Audible accounts, Phone, Google Drive, Other)
create table if not exists public.audio_accounts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  source_type text not null default 'audible' check (source_type in ('audible', 'phone', 'google_drive', 'other')),
  is_active boolean not null default true,
  notes text,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists audio_accounts_user_sort_idx
  on public.audio_accounts (user_id, sort_order asc, created_at asc);

alter table public.audio_accounts enable row level security;

create policy "Users can view their own audio accounts"
  on public.audio_accounts for select using (auth.uid() = user_id);
create policy "Users can insert their own audio accounts"
  on public.audio_accounts for insert with check (auth.uid() = user_id);
create policy "Users can update their own audio accounts"
  on public.audio_accounts for update using (auth.uid() = user_id);
create policy "Users can delete their own audio accounts"
  on public.audio_accounts for delete using (auth.uid() = user_id);

-- 2. Audio Books
create table if not exists public.audio_books (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  account_id uuid not null references public.audio_accounts(id) on delete cascade,
  title text not null,
  author text not null default '',
  release_date text,
  cover_url text,
  status text not null default 'unread' check (status in ('unread', 'currently_reading', 'read')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists audio_books_user_account_created_idx
  on public.audio_books (user_id, account_id, created_at desc);

alter table public.audio_books enable row level security;

create policy "Users can view their own audio books"
  on public.audio_books for select using (auth.uid() = user_id);
create policy "Users can insert their own audio books"
  on public.audio_books for insert with check (auth.uid() = user_id);
create policy "Users can update their own audio books"
  on public.audio_books for update using (auth.uid() = user_id);
create policy "Users can delete their own audio books"
  on public.audio_books for delete using (auth.uid() = user_id);
