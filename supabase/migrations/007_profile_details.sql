alter table public.profiles
  add column if not exists full_name text,
  add column if not exists target_role text,
  add column if not exists experience_level text,
  add column if not exists professional_status text,
  add column if not exists profession text,
  add column if not exists interests text[] not null default '{}',
  add column if not exists onboarding_completed boolean not null default false;

grant update on public.profiles to authenticated;

create policy "Users can update their own profile details"
  on public.profiles
  for update
  to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);
