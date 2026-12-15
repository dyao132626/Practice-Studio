-- Run this once in your Supabase project:
-- Dashboard -> SQL Editor -> New Query -> Paste & Click "Run"

create table if not exists practice_progress (
  sync_key text not null,
  piece_id text not null,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  primary key (sync_key, piece_id)
);

-- Enable Row Level Security and allow read/write via your anon key
alter table practice_progress enable row level security;

create policy "Allow sync_key read/write"
  on practice_progress
  for all
  using (true)
  with check (true);
