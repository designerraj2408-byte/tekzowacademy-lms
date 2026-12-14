-- RLS boundary tests for the Phase 1 schema (pgTAP).
-- Run locally with: npx supabase test db
begin;
create extension if not exists pgtap with schema extensions;

select plan(22);

-- Fixtures: three users created through auth.users so the trigger runs.
insert into auth.users (id, email, raw_user_meta_data, aud, role)
values
  ('11111111-1111-1111-1111-111111111111', 'student-a@test.local', '{"full_name":"Student A"}', 'authenticated', 'authenticated'),
  ('22222222-2222-2222-2222-222222222222', 'student-b@test.local', '{"full_name":"Student B"}', 'authenticated', 'authenticated'),
  ('33333333-3333-3333-3333-333333333333', 'admin@test.local',     '{"full_name":"Admin"}',     'authenticated', 'authenticated');

-- Promote the third user to admin as the (trusted) postgres role.
insert into public.user_roles (user_id, role) values ('33333333-3333-3333-3333-333333333333', 'admin');
insert into public.categories (name, slug, is_active) values ('Hidden Category', 'hidden-category', false);

-- Trigger behaviour ---------------------------------------------------------
select is((select full_name from public.profiles where id = '11111111-1111-1111-1111-111111111111'),
          'Student A', 'signup trigger creates profile with full_name');
select is((select array_agg(role::text) from public.user_roles where user_id = '11111111-1111-1111-1111-111111111111'),
          array['student'], 'signup trigger grants only the student role');

-- RLS is enabled ------------------------------------------------------------
select ok((select relrowsecurity from pg_class where oid = 'public.profiles'::regclass),   'RLS on profiles');
select ok((select relrowsecurity from pg_class where oid = 'public.user_roles'::regclass), 'RLS on user_roles');
select ok((select relrowsecurity from pg_class where oid = 'public.categories'::regclass), 'RLS on categories');

-- Anonymous visitor -----------------------------------------------------------
set local role anon;
set local request.jwt.claims = '{"role":"anon"}';

select throws_ok($$ select * from public.profiles $$, '42501', null, 'anon cannot read profiles');
select throws_ok($$ select * from public.user_roles $$, '42501', null, 'anon cannot read user_roles');
select is((select count(*)::int from public.categories where slug = 'hidden-category'), 0, 'anon cannot see inactive categories');

-- Student A ---------------------------------------------------------------
set local role authenticated;
set local request.jwt.claims = '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}';

select is((select count(*)::int from public.profiles), 1, 'student sees only own profile');
select is((select count(*)::int from public.profiles where id = '22222222-2222-2222-2222-222222222222'), 0,
          'student A cannot read student B profile');
select is((select count(*)::int from public.user_roles where user_id <> '11111111-1111-1111-1111-111111111111'), 0,
          'student cannot read other users roles');

update public.profiles set full_name = 'Renamed' where id = '22222222-2222-2222-2222-222222222222';
select is((select full_name from public.profiles where id = '11111111-1111-1111-1111-111111111111'), 'Student A',
          'own profile untouched by attempted cross-user update');

select lives_ok($$ update public.profiles set full_name = 'Student A2' where id = '11111111-1111-1111-1111-111111111111' $$,
                'student can update own full_name');
select throws_ok($$ update public.profiles set status = 'deactivated' where id = '11111111-1111-1111-1111-111111111111' $$,
                 '42501', null, 'student cannot change own status');

select throws_ok($$ insert into public.user_roles (user_id, role) values ('11111111-1111-1111-1111-111111111111', 'admin') $$,
                 '42501', null, 'student cannot self-assign admin role');
select throws_ok($$ update public.user_roles set role = 'admin' where user_id = '11111111-1111-1111-1111-111111111111' $$,
                 '42501', null, 'student cannot upgrade own role');
select throws_ok($$ insert into public.categories (name, slug) values ('Nope', 'nope') $$,
                 '42501', null, 'student cannot create categories');
select is(public.is_admin(), false, 'is_admin() false for student');

-- Admin -------------------------------------------------------------------
set local request.jwt.claims = '{"sub":"33333333-3333-3333-3333-333333333333","role":"authenticated"}';

select is((select count(*)::int from public.profiles), 3, 'admin reads all profiles');
select is((select count(*)::int from public.categories where slug = 'hidden-category'), 1, 'admin sees inactive categories');
select lives_ok($$ insert into public.categories (name, slug) values ('Admin Made', 'admin-made') $$, 'admin can create categories');

-- Deactivated admin loses privileges ---------------------------------------
reset role;
update public.profiles set status = 'deactivated' where id = '33333333-3333-3333-3333-333333333333';
set local role authenticated;
set local request.jwt.claims = '{"sub":"33333333-3333-3333-3333-333333333333","role":"authenticated"}';
select is(public.is_admin(), false, 'deactivated admin is no longer treated as admin');

select * from finish();
rollback;
