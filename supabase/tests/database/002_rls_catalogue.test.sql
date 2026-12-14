-- RLS tests for the Phase 2 catalogue (pgTAP).
begin;
create extension if not exists pgtap with schema extensions;
select plan(12);

insert into auth.users (id, email, raw_user_meta_data, aud, role) values
  ('44444444-4444-4444-4444-444444444444', 'teacher@test.local', '{"full_name":"Teacher T"}', 'authenticated', 'authenticated'),
  ('55555555-5555-5555-5555-555555555555', 'student@test.local', '{"full_name":"Student S"}', 'authenticated', 'authenticated');
insert into public.user_roles (user_id, role) values ('44444444-4444-4444-4444-444444444444', 'teacher');

insert into public.categories (id, name, slug) values ('aaaaaaaa-0000-0000-0000-000000000001', 'Cat', 'cat-test');
insert into public.courses (id, category_id, title, slug, status) values
  ('cccccccc-0000-0000-0000-000000000001', 'aaaaaaaa-0000-0000-0000-000000000001', 'Published Course', 'published-course', 'published'),
  ('cccccccc-0000-0000-0000-000000000002', 'aaaaaaaa-0000-0000-0000-000000000001', 'Draft Course', 'draft-course', 'draft');
insert into public.course_instructors (course_id, instructor_id) values
  ('cccccccc-0000-0000-0000-000000000002', '44444444-4444-4444-4444-444444444444');
insert into public.course_pricing (course_id, price_minor) values ('cccccccc-0000-0000-0000-000000000001', 1000000);
insert into public.course_sections (id, course_id, title, is_published) values
  ('dddddddd-0000-0000-0000-000000000001', 'cccccccc-0000-0000-0000-000000000001', 'Intro', true);
insert into public.lessons (section_id, title, status, content_json, video_asset_id) values
  ('dddddddd-0000-0000-0000-000000000001', 'Lesson 1', 'published', '{"secret":"paid content"}', 'asset-123'),
  ('dddddddd-0000-0000-0000-000000000001', 'Lesson draft', 'draft', '{}', null);

select isnt((select published_at from public.courses where slug = 'published-course'), null, 'published_at stamped on publish');

set local role anon;
set local request.jwt.claims = '{"role":"anon"}';
select is((select count(*)::int from public.courses), 1, 'anon sees only published courses');
select is((select count(*)::int from public.course_catalog), 1, 'catalog lists the published course');
select is((select lesson_count from public.course_catalog), 1, 'catalog counts only published lessons');
select is((select count(*)::int from public.lessons), 1, 'anon sees published lesson outline only');
select throws_ok($$ select content_json from public.lessons $$, '42501', null, 'anon cannot read lesson content');
select throws_ok($$ select video_asset_id from public.lessons $$, '42501', null, 'anon cannot read video asset ids');
select throws_ok($$ select * from public.lesson_resources $$, '42501', null, 'anon cannot read lesson resources');

set local role authenticated;
set local request.jwt.claims = '{"sub":"55555555-5555-5555-5555-555555555555","role":"authenticated"}';
select throws_ok($$ select content_json from public.lessons $$, '42501', null, 'student cannot read lesson content via API');
select throws_ok($$ insert into public.courses (category_id, title, slug) values ('aaaaaaaa-0000-0000-0000-000000000001', 'Hack', 'hack') $$,
                 '42501', null, 'student cannot create courses (RLS)');

set local request.jwt.claims = '{"sub":"44444444-4444-4444-4444-444444444444","role":"authenticated"}';
select is((select count(*)::int from public.courses where slug = 'draft-course'), 1, 'teacher sees own draft course');
update public.courses set status = 'published' where slug = 'draft-course';
select is((select status::text from public.courses where slug = 'draft-course'), 'draft',
          'teacher cannot publish (admin approval required)');

select * from finish();
rollback;
