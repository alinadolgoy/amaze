-- Run this in your Supabase SQL Editor to create the Owlpost table and RLS policies.

create table if not exists public.owlpost_deliveries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  delivery_date date not null,
  content jsonb not null,
  email_count integer not null default 1,
  created_at timestamptz not null default now(),
  constraint owlpost_deliveries_user_date_unique unique (user_id, delivery_date)
);

create index if not exists owlpost_deliveries_user_date_idx
  on public.owlpost_deliveries (user_id, delivery_date desc);

alter table public.owlpost_deliveries enable row level security;

create policy "Users can view their own Owlpost deliveries"
  on public.owlpost_deliveries
  for select
  using (auth.uid() = user_id);

create policy "Users can update their own Owlpost deliveries"
  on public.owlpost_deliveries
  for update
  using (auth.uid() = user_id);

create policy "Users can delete their own Owlpost deliveries"
  on public.owlpost_deliveries
  for delete
  using (auth.uid() = user_id);
