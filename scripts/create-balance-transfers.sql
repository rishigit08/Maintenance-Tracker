-- Run this once in the Supabase SQL editor (Dashboard → SQL Editor → New query).
-- Creates the table that backs the "Balance transfer" feature in the Log expense sheet.
-- A transfer moves money from Cash in hand → Online balance (net closing unchanged).

create table if not exists public.balance_transfers (
  id         uuid primary key default gen_random_uuid(),
  amount     numeric not null,
  date       date    not null,
  month      text    not null,
  created_at timestamptz default now()
);

-- App uses the anon key (same as the other tables), so keep RLS off to allow read/write.
alter table public.balance_transfers disable row level security;
