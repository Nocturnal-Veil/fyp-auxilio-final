-- Safe, standalone function update for databases where migration 009 is already applied.
-- This changes only follow-up ordering; it does not alter tables or data.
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
