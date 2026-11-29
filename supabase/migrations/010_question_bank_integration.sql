-- Materialized copies let the existing UUID session, report, answer, and
-- follow-up flow use rows imported into the four specialist bank tables.
alter table public.questions
  add column if not exists source_bank text,
  add column if not exists source_question_id text,
  add column if not exists category text,
  add column if not exists field_slug text,
  add column if not exists competency text,
  add column if not exists evaluation_criteria text,
  add column if not exists counterquestion_text text,
  add column if not exists followup_expected_concepts jsonb
    check (jsonb_typeof(followup_expected_concepts) = 'array'),
  add column if not exists max_counterquestions integer not null default 1 check (max_counterquestions >= 0);

create unique index if not exists questions_source_bank_question_uidx
  on public.questions (source_bank, source_question_id);

create index if not exists questions_source_bank_active_difficulty_idx
  on public.questions (source_bank, difficulty)
  where source_bank is not null and is_active;
