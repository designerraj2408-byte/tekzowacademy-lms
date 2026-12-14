-- RLS tests for Phase 3 learning tables (pgTAP).
begin;
create extension if not exists pgtap with schema extensions;
select plan(14);

insert into auth.users (id, email, raw_user_meta_data, aud, role) values
  ('a1111111-1111-1111-1111-111111111111', 'enrolled@test.local', '{"full_name":"Enrolled"}', 'authenticated', 'authenticated'),
  ('b2222222-2222-2222-2222-222222222222', 'outsider@test.local', '{"full_name":"Outsider"}', 'authenticated', 'authenticated');

insert into public.categories (id, name, slug) values ('aaaaaaaa-0000-0000-0000-0000000000a1', 'Cat', 'cat-learn');
insert into public.courses (id, category_id, title, slug, status) values
  ('cccccccc-0000-0000-0000-0000000000c1', 'aaaaaaaa-0000-0000-0000-0000000000a1', 'Learn Course', 'learn-course', 'published');
insert into public.course_sections (id, course_id, title, is_published) values
  ('dddddddd-0000-0000-0000-0000000000d1', 'cccccccc-0000-0000-0000-0000000000c1', 'S1', true);
insert into public.lessons (id, section_id, title, status, is_preview, video_provider, video_asset_id) values
  ('eeeeeeee-0000-0000-0000-0000000000e1', 'dddddddd-0000-0000-0000-0000000000d1', 'Paid lesson', 'published', false, 'youtube', 'dQw4w9WgXcQ'),
  ('eeeeeeee-0000-0000-0000-0000000000e2', 'dddddddd-0000-0000-0000-0000000000d1', 'Preview lesson', 'published', true, 'youtube', 'aaaaaaaaaaa');
insert into public.enrollments (student_id, course_id, source) values
  ('a1111111-1111-1111-1111-111111111111', 'cccccccc-0000-0000-0000-0000000000c1', 'grant');

-- anon
set local role anon;
set local request.jwt.claims = '{"role":"anon"}';
select is((select count(*)::int from public.get_lesson_content('eeeeeeee-0000-0000-0000-0000000000e1')), 0, 'anon cannot get paid lesson content');
select is((select count(*)::int from public.get_lesson_content('eeeeeeee-0000-0000-0000-0000000000e2')), 1, 'anon can get preview lesson content');

-- outsider (not enrolled)
set local role authenticated;
set local request.jwt.claims = '{"sub":"b2222222-2222-2222-2222-222222222222","role":"authenticated"}';
select is(public.can_access_lesson('eeeeeeee-0000-0000-0000-0000000000e1'), false, 'outsider cannot access paid lesson');
select is((select count(*)::int from public.enrollments), 0, 'outsider sees no enrolments of others');
select throws_ok($$ insert into public.lesson_progress (lesson_id) values ('eeeeeeee-0000-0000-0000-0000000000e1') $$,
                 '42501', null, 'outsider cannot record progress on a paid lesson');
select throws_ok($$ insert into public.enrollments (student_id, course_id) values ('b2222222-2222-2222-2222-222222222222', 'cccccccc-0000-0000-0000-0000000000c1') $$,
                 '42501', null, 'student cannot self-enrol through the API');

-- enrolled student
set local request.jwt.claims = '{"sub":"a1111111-1111-1111-1111-111111111111","role":"authenticated"}';
select is(public.can_access_lesson('eeeeeeee-0000-0000-0000-0000000000e1'), true, 'enrolled student can access paid lesson');
select is((select video_asset_id from public.get_lesson_content('eeeeeeee-0000-0000-0000-0000000000e1')), 'dQw4w9WgXcQ', 'enrolled student gets video id');
select lives_ok($$ insert into public.lesson_progress (lesson_id, last_position_seconds) values ('eeeeeeee-0000-0000-0000-0000000000e1', 30) $$,
                'enrolled student records progress');
select lives_ok($$ insert into public.student_notes (lesson_id, note_body) values ('eeeeeeee-0000-0000-0000-0000000000e1', 'my note') $$,
                'enrolled student writes a note');
select lives_ok($$ insert into public.bookmarks (lesson_id) values ('eeeeeeee-0000-0000-0000-0000000000e1') $$,
                'enrolled student bookmarks a lesson');
select throws_ok($$ insert into public.student_notes (student_id, lesson_id, note_body) values ('b2222222-2222-2222-2222-222222222222', 'eeeeeeee-0000-0000-0000-0000000000e2', 'spoof') $$,
                 '42501', null, 'cannot write a note as another student');

-- outsider cannot see the enrolled student's notes/progress
set local request.jwt.claims = '{"sub":"b2222222-2222-2222-2222-222222222222","role":"authenticated"}';
select is((select count(*)::int from public.student_notes), 0, 'outsider cannot read others notes');
select is((select count(*)::int from public.lesson_progress), 0, 'outsider cannot read others progress');

select * from finish();
rollback;
