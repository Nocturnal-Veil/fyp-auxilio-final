-- Migration 010 may have been applied with a partial unique index. PostgREST
-- upserts specify the two columns without a predicate, so replace it with a
-- full unique index that PostgreSQL can infer for ON CONFLICT.
drop index if exists public.questions_source_bank_question_uidx;

create unique index questions_source_bank_question_uidx
  on public.questions (source_bank, source_question_id);
