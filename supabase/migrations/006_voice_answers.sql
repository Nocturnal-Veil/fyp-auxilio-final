-- Preserve the canonical transcript while recording how an answer was entered.

alter table public.session_answers
  add column answer_source text not null default 'written'
    check (answer_source in ('written', 'voice')),
  add column voice_metadata jsonb not null default '{}'::jsonb
    check (jsonb_typeof(voice_metadata) = 'object');

