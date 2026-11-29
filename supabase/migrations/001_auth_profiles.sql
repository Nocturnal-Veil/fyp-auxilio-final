-- Run this in the Supabase SQL Editor before testing sign-up.
-- The trigger makes one profile row for each user created in Supabase Auth.

create type public.app_role as enum ('user', 'admin');

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  role public.app_role not null default 'user',
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

grant usage on schema public to authenticated;
grant select on public.profiles to authenticated;

create policy "Users can view their own profile"
  on public.profiles
  for select
  to authenticated
  using ((select auth.uid()) = id);

-- Do not add a client update policy for this table: it would allow a user to
-- attempt to change their own role. Promote admins only with the SQL below or
-- from a secure server-side admin action using the Supabase service-role key.

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = ''
as $$
begin
  insert into public.profiles (id)
  values (new.id);
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- Optional: run once if users already exist before this migration.
insert into public.profiles (id)
select id from auth.users
on conflict (id) do nothing;

-- Promote a specific user after they have signed up:
-- update public.profiles set role = 'admin' where id = '<their-auth-user-uuid>';
