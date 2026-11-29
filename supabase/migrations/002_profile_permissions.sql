-- Run this in the Supabase SQL Editor if 001_auth_profiles.sql was already run.
-- RLS decides WHICH profile a user can read; these grants allow authenticated
-- requests to read the table at all.
grant usage on schema public to authenticated;
grant select on public.profiles to authenticated;
