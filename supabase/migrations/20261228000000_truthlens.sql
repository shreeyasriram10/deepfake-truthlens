-- TruthLens cloud backup. Media files and thumbnails are never stored here.
-- Every table is private to its owner through row level security.

create table public.analyses (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  kind text not null check (kind in ('image', 'video', 'audio')),
  sha256 text not null check (sha256 ~ '^[0-9a-f]{64}$'),
  classification text not null check (classification in ('potentially_manipulated', 'no_manipulation_detected', 'inconclusive', 'unavailable')),
  data jsonb not null check (pg_column_size(data) < 1000000),
  created_at timestamptz not null,
  unique (id, user_id)
);
create index analyses_owner_time on public.analyses (user_id, created_at desc);
create index analyses_owner_hash on public.analyses (user_id, sha256);

create table public.investigations (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  ref text not null,
  title text not null check (length(title) between 1 and 200),
  status text not null check (status in ('open', 'in_review', 'closed')),
  priority text not null check (priority in ('low', 'medium', 'high')),
  data jsonb not null check (pg_column_size(data) < 1000000),
  created_at timestamptz not null,
  updated_at timestamptz not null,
  unique (id, user_id)
);
create index investigations_owner_time on public.investigations (user_id, updated_at desc);

-- The composite keys make it impossible to link one user's case to another user's analysis.
create table public.investigation_analyses (
  investigation_id uuid not null,
  analysis_id uuid not null,
  user_id uuid not null default auth.uid(),
  added_at timestamptz not null default now(),
  primary key (investigation_id, analysis_id),
  foreign key (investigation_id, user_id) references public.investigations (id, user_id) on delete cascade,
  foreign key (analysis_id, user_id) references public.analyses (id, user_id) on delete cascade
);
create index investigation_analyses_analysis on public.investigation_analyses (analysis_id);
create index investigation_analyses_owner on public.investigation_analyses (user_id);

alter table public.analyses enable row level security;
alter table public.investigations enable row level security;
alter table public.investigation_analyses enable row level security;

create policy "owner only" on public.analyses for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "owner only" on public.investigations for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "owner only" on public.investigation_analyses for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

revoke all on public.analyses, public.investigations, public.investigation_analyses from anon;
grant select, insert, update, delete on public.analyses, public.investigations, public.investigation_analyses to authenticated;
