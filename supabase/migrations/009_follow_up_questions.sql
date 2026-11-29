-- Verification follow-ups: each answer is evaluated on its own, and a weak answer
-- (overall score below 50) gets an easier follow-up on the same concept. The pair
-- is classified into a verdict when the session completes.

alter table public.questions
  add column parent_question_id uuid references public.questions(id) on delete set null;

create index questions_parent_idx on public.questions(parent_question_id) where parent_question_id is not null;

alter table public.session_answers
  add column evaluation_status text not null default 'pending'
    check (evaluation_status in ('pending', 'completed', 'fallback')),
  add column verdict text
    check (verdict in ('knows_concept', 'gap_confirmed', 'unsupported', 'not_verified')),
  add column recovered_score numeric(5, 2)
    check (recovered_score is null or recovered_score between 0 and 100);

-- Answers saved before this migration were evaluated by the old end-of-session batch.
update public.session_answers set evaluation_status = 'completed' where semantic_score is not null;
update public.session_answers set evaluation_status = 'fallback' where semantic_score is null and overall_score is not null;

-- Inserts a follow-up directly after its parent question (and any existing
-- follow-ups for that parent). The session row lock preserves ordering and caps.
create or replace function public.insert_follow_up_question(p_session_id uuid, p_question_id uuid, p_max_follow_ups integer)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  ids uuid[];
  session_status public.interview_session_status;
  follow_up_count integer;
  parent_id uuid;
  parent_at integer;
  insert_at integer;
begin
  select question_ids, status into ids, session_status
  from public.interview_sessions
  where id = p_session_id
  for update;

  if ids is null or session_status <> 'in_progress' or p_max_follow_ups <= 0 then
    return false;
  end if;

  select parent_question_id into parent_id
  from public.questions
  where id = p_question_id;

  if parent_id is null or p_question_id = any(ids) then
    return false;
  end if;

  parent_at := array_position(ids, parent_id);
  if parent_at is null or not exists (
    select 1 from public.session_answers
    where session_id = p_session_id and question_id = parent_id
  ) then
    return false;
  end if;

  select count(*) into follow_up_count
  from public.questions
  where id = any(ids) and parent_question_id is not null;

  if follow_up_count >= p_max_follow_ups then
    return false;
  end if;

  -- Keep follow-ups for this parent together immediately after it. This makes
  -- the interview order Q1 -> Q1 follow-up -> Q2 instead of delaying follow-ups.
  insert_at := parent_at + 1;
  while insert_at <= cardinality(ids) loop
    exit when not exists (
      select 1 from public.questions
      where id = ids[insert_at] and parent_question_id = parent_id
    );
    insert_at := insert_at + 1;
  end loop;

  if insert_at > cardinality(ids) then
    ids := ids || p_question_id;
  else
    ids := ids[1:insert_at - 1] || p_question_id || ids[insert_at:cardinality(ids)];
  end if;

  update public.interview_sessions set question_ids = ids where id = p_session_id;
  return true;
end;
$$;

revoke all on function public.insert_follow_up_question(uuid, uuid, integer) from public, anon, authenticated;
grant execute on function public.insert_follow_up_question(uuid, uuid, integer) to service_role;
