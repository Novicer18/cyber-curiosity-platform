-- Promote your account to administrator WITHOUT using any secret key.
--
-- Prerequisite: the migrations in supabase/migrations/ have been applied.
--
-- 1. Supabase Dashboard → Authentication → Users → "Add user" → "Create new user"
--    Enter your email + a strong password and tick "Auto Confirm User".
-- 2. Dashboard → SQL Editor → run the statement below with YOUR email.
--
-- Works whether the user was created before or after the migrations: if the
-- profile row is missing (user created before the signup trigger existed),
-- it is created here.
--
-- Only one administrator can exist (enforced by a unique index).
insert into public.profiles (id, email, role)
select id, email, 'admin'
from auth.users
where email = lower('you@example.com')
on conflict (id) do update set role = 'admin';

-- Verify (should return exactly one row with role = admin):
select id, email, role from public.profiles where role = 'admin';
