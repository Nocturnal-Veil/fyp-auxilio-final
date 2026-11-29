-- The server routes use the service_role key and must be able to access
-- tables protected by RLS. service_role still needs table privileges.
grant usage on schema public to service_role;
grant select, insert, update, delete on public.profiles to service_role;
grant select, insert, update, delete on public.topics to service_role;
grant select, insert, update, delete on public.questions to service_role;
grant select, insert, update, delete on public.interview_sessions to service_role;
grant select, insert, update, delete on public.session_answers to service_role;
