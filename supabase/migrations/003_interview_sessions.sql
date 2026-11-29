-- Interview question bank, sessions, answers, and access controls.
-- Run this after 001_auth_profiles.sql and 002_profile_permissions.sql.

create extension if not exists pgcrypto;

create type public.interview_session_status as enum ('in_progress', 'completed', 'abandoned');

create table public.topics (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  description text,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

create table public.questions (
  id uuid primary key default gen_random_uuid(),
  topic_id uuid not null references public.topics(id) on delete cascade,
  difficulty text not null check (difficulty in ('beginner', 'intermediate', 'advanced')),
  prompt text not null check (char_length(trim(prompt)) > 0),
  reference_answer text not null check (char_length(trim(reference_answer)) > 0),
  -- [{"name":"Cache invalidation","keywords":["ttl"],"weight":30}]
  concepts jsonb not null default '[]'::jsonb check (jsonb_typeof(concepts) = 'array'),
  is_active boolean not null default true,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.interview_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  topic_id uuid not null references public.topics(id) on delete restrict,
  question_ids uuid[] not null check (cardinality(question_ids) > 0),
  status public.interview_session_status not null default 'in_progress',
  overall_score numeric(5, 2),
  llm_status text not null default 'not_started' check (llm_status in ('not_started', 'completed', 'fallback')),
  started_at timestamptz not null default now(),
  completed_at timestamptz
);

create table public.session_answers (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.interview_sessions(id) on delete cascade,
  question_id uuid not null references public.questions(id) on delete restrict,
  answer_text text not null check (char_length(trim(answer_text)) > 0),
  correctness_score numeric(5, 2) not null,
  semantic_score numeric(5, 2),
  overall_score numeric(5, 2),
  matched_concepts text[] not null default '{}',
  missing_concepts text[] not null default '{}',
  strengths text[] not null default '{}',
  feedback text,
  evaluation_version text not null default 'rubric-v1',
  submitted_at timestamptz not null default now(),
  unique (session_id, question_id)
);

create index questions_topic_active_idx on public.questions(topic_id) where is_active;
create index interview_sessions_user_started_idx on public.interview_sessions(user_id, started_at desc);
create index session_answers_session_idx on public.session_answers(session_id);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger questions_set_updated_at
before update on public.questions
for each row execute procedure public.set_updated_at();

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public, auth
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  );
$$;

grant execute on function public.is_admin() to authenticated;

alter table public.topics enable row level security;
alter table public.questions enable row level security;
alter table public.interview_sessions enable row level security;
alter table public.session_answers enable row level security;

grant select, insert, update, delete on public.topics to authenticated;
grant select, insert, update, delete on public.questions to authenticated;
grant select, insert, update, delete on public.interview_sessions to authenticated;
grant select, insert, update, delete on public.session_answers to authenticated;

create policy "Authenticated users can view topics"
  on public.topics for select to authenticated using (true);
create policy "Admins manage topics"
  on public.topics for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- Questions intentionally have no learner SELECT policy: reference answers stay server-only.
create policy "Admins manage questions"
  on public.questions for all to authenticated using (public.is_admin()) with check (public.is_admin());

create policy "Users manage their own sessions"
  on public.interview_sessions for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "Users manage answers in their sessions"
  on public.session_answers for all to authenticated
  using (exists (
    select 1 from public.interview_sessions sessions
    where sessions.id = session_id and sessions.user_id = (select auth.uid())
  ))
  with check (exists (
    select 1 from public.interview_sessions sessions
    where sessions.id = session_id and sessions.user_id = (select auth.uid())
  ));
