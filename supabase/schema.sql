-- Carta de Patrão Local — Supabase schema
--
-- Run once in the Supabase SQL editor (or `supabase db push`) for the project
-- referenced by EXPO_PUBLIC_SUPABASE_URL. Every table is row-level secured so
-- the public anon key can only ever reach the signed-in user's own rows.

-- ---------------------------------------------------------------- profiles --

create table if not exists public.profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  display_name text,
  email        text,
  avatar_url   text,
  provider     text,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

alter table public.profiles enable row level security;

drop policy if exists "profiles are self-service" on public.profiles;
create policy "profiles are self-service" on public.profiles
  for all using (auth.uid() = id) with check (auth.uid() = id);

-- ------------------------------------------------------------ exam results --

create table if not exists public.exam_results (
  -- Mirrors the client-generated id so re-syncing an attempt is idempotent.
  id              text primary key,
  user_id         uuid not null references auth.users (id) on delete cascade,
  mode            text not null check (mode in ('real', 'study', 'custom', 'drill')),
  taken_at        timestamptz not null,
  total_questions integer not null,
  correct_answers integer not null,
  percentage      integer not null,
  passed          boolean not null,
  time_spent      integer not null,
  subject_results jsonb not null default '{}'::jsonb,
  answers         jsonb not null default '[]'::jsonb,
  created_at      timestamptz not null default now()
);

create index if not exists exam_results_user_taken_idx
  on public.exam_results (user_id, taken_at desc);

alter table public.exam_results enable row level security;

drop policy if exists "exam results are self-service" on public.exam_results;
create policy "exam results are self-service" on public.exam_results
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- --------------------------------------------------------- question reports --

create table if not exists public.question_reports (
  id              text primary key,
  -- Null when an anonymous (not signed-in) user reports a question.
  user_id         uuid references auth.users (id) on delete set null,
  question_id     text not null,
  question_subject text,
  question_text   text,
  reason          text not null check (reason in (
    'wrong_answer', 'wrong_explanation', 'ambiguous', 'typo', 'outdated', 'other'
  )),
  comment         text,
  -- Triage state, maintained by you in the dashboard.
  review_status   text not null default 'open'
    check (review_status in ('open', 'accepted', 'rejected', 'fixed')),
  created_at      timestamptz not null default now()
);

create index if not exists question_reports_question_idx
  on public.question_reports (question_id, created_at desc);

alter table public.question_reports enable row level security;

-- Anyone using the app may file a report, including signed-out users.
drop policy if exists "anyone can report a question" on public.question_reports;
create policy "anyone can report a question" on public.question_reports
  for insert to anon, authenticated with check (
    user_id is null or auth.uid() = user_id
  );

-- ...but only the author can read their own reports back.
drop policy if exists "authors read their reports" on public.question_reports;
create policy "authors read their reports" on public.question_reports
  for select to authenticated using (auth.uid() = user_id);

-- --------------------------------------------------------------- bookmarks --

create table if not exists public.bookmarks (
  user_id     uuid not null references auth.users (id) on delete cascade,
  question_id text not null,
  created_at  timestamptz not null default now(),
  primary key (user_id, question_id)
);

alter table public.bookmarks enable row level security;

drop policy if exists "bookmarks are self-service" on public.bookmarks;
create policy "bookmarks are self-service" on public.bookmarks
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- -------------------------------------------------------- question mastery --

create table if not exists public.question_mastery (
  user_id      uuid not null references auth.users (id) on delete cascade,
  question_id  text not null,
  subject      text,
  seen         integer not null default 0,
  correct      integer not null default 0,
  last_seen_at timestamptz,
  last_correct boolean,
  primary key (user_id, question_id)
);

alter table public.question_mastery enable row level security;

drop policy if exists "mastery is self-service" on public.question_mastery;
create policy "mastery is self-service" on public.question_mastery
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
