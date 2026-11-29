-- A skipped original or follow-up is a completed answer with a recorded zero.
alter table public.session_answers
  add column if not exists is_skipped boolean not null default false;
