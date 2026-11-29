-- 007 granted UPDATE on every profiles column, which let any signed-in user
-- set their own role to 'admin'. Replace it with a column-level grant that
-- leaves out id, role and created_at. Roles change only through the SQL editor
-- or the service-role key (see the comment at the end of 001_auth_profiles.sql).

revoke update on public.profiles from authenticated;

grant update (
  full_name,
  target_role,
  experience_level,
  professional_status,
  profession,
  interests,
  onboarding_completed
) on public.profiles to authenticated;

-- Check after running: this must return no rows.
-- select column_name from information_schema.column_privileges
-- where table_schema = 'public' and table_name = 'profiles'
--   and grantee = 'authenticated' and privilege_type = 'UPDATE'
--   and column_name in ('id', 'role', 'created_at');
