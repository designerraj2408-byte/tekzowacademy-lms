-- pgTAP: assessments, grading and notifications.
begin;
create extension if not exists pgtap with schema extensions;
select plan(20);

insert into auth.users (id, email, raw_user_meta_data, aud, role) values
  ('a1111111-0000-0000-0000-000000000001', 'stu@test.local', '{"full_name":"Stu"}', 'authenticated', 'authenticated'),
  ('a1111111-0000-0000-0000-000000000002', 'other@test.local', '{"full_name":"Other"}', 'authenticated', 'authenticated'),
  ('a1111111-0000-0000-0000-000000000003', 'teach@test.local', '{"full_name":"Teach"}', 'authenticated', 'authenticated');
insert into public.user_roles (user_id, role) values ('a1111111-0000-0000-0000-000000000003', 'teacher');

insert into public.categories (id, name, slug) values ('aaaaaaaa-0000-0000-0000-0000000000f1', 'Cat', 'cat-assess');
insert into public.courses (id, category_id, title, slug, status) values
  ('cccccccc-0000-0000-0000-0000000000f1', 'aaaaaaaa-0000-0000-0000-0000000000f1', 'Assess Course', 'assess-course', 'published');
insert into public.course_instructors (course_id, instructor_id) values ('cccccccc-0000-0000-0000-0000000000f1', 'a1111111-0000-0000-0000-000000000003');
insert into public.enrollments (student_id, course_id) values ('a1111111-0000-0000-0000-000000000001', 'cccccccc-0000-0000-0000-0000000000f1');

insert into public.assignments (id, course_id, title, is_published, allow_resubmission, due_at, allow_late) values
  ('11111111-aaaa-0000-0000-000000000001', 'cccccccc-0000-0000-0000-0000000000f1', 'Essay', true, false, null, true),
  ('11111111-aaaa-0000-0000-000000000002', 'cccccccc-0000-0000-0000-0000000000f1', 'Closed', true, false, now() - interval '1 day', false);

insert into public.quizzes (id, course_id, title, is_published, pass_percentage, max_attempts) values
  ('22222222-bbbb-0000-0000-000000000001', 'cccccccc-0000-0000-0000-0000000000f1', 'Quiz 1', true, 50, 2);
insert into public.quiz_questions (id, quiz_id, question_type, prompt, options_json, correct_answer_json, points, sort_order) values
  ('33333333-cccc-0000-0000-000000000001', '22222222-bbbb-0000-0000-000000000001', 'single', 'Q1',
   '[{"id":"a","text":"A"},{"id":"b","text":"B"}]', '["a"]', 1, 1),
  ('33333333-cccc-0000-0000-000000000002', '22222222-bbbb-0000-0000-000000000001', 'multiple', 'Q2',
   '[{"id":"a","text":"A"},{"id":"b","text":"B"},{"id":"c","text":"C"}]', '["a","c"]', 2, 2);

-- Student ---------------------------------------------------------------
set local role authenticated;
set local request.jwt.claims = '{"sub":"a1111111-0000-0000-0000-000000000001","role":"authenticated"}';

select is((select count(*)::int from public.quiz_questions), 0, 'student cannot read quiz questions (answer keys)');
select throws_ok($$ select question_snapshot from public.quiz_attempts $$, '42501', null, 'student cannot select attempt snapshots');

create temp table att on commit drop as select * from public.start_quiz_attempt('22222222-bbbb-0000-0000-000000000001');
select is((select attempt_number from att), 1, 'first attempt starts');
select ok(not ((select questions from att)::text like '%correct%'), 'started attempt payload has no answer keys');
select is((select attempt_id from public.start_quiz_attempt('22222222-bbbb-0000-0000-000000000001')), (select attempt_id from att), 'starting again resumes the open attempt');

select results_eq(
  $$ select score, max_score, passed from public.submit_quiz_attempt((select attempt_id from att),
       '{"33333333-cccc-0000-0000-000000000001":["a"],"33333333-cccc-0000-0000-000000000002":["a"]}') $$,
  $$ values (1::numeric, 3::numeric, false) $$,
  'partial multi-select earns nothing; single correct earns its points');

create temp table att2 on commit drop as select * from public.start_quiz_attempt('22222222-bbbb-0000-0000-000000000001');
select results_eq(
  $$ select score, passed from public.submit_quiz_attempt((select attempt_id from att2),
       '{"33333333-cccc-0000-0000-000000000001":["a"],"33333333-cccc-0000-0000-000000000002":["c","a","a"]}') $$,
  $$ values (3::numeric, true) $$,
  'exact set match (order/duplicates ignored) scores full marks');
select throws_ok($$ select * from public.start_quiz_attempt('22222222-bbbb-0000-0000-000000000001') $$,
                 'P0001', 'No attempts left', 'max_attempts enforced');
select isnt((select questions from public.get_attempt_review((select attempt_id from att2))), null, 'review available after submit');

select lives_ok($$ insert into public.assignment_submissions (assignment_id, text_answer) values ('11111111-aaaa-0000-0000-000000000001', 'My essay') $$,
                'student submits assignment');
select throws_ok($$ update public.assignment_submissions set text_answer = 'again' where assignment_id = '11111111-aaaa-0000-0000-000000000001' $$,
                 'P0001', 'Resubmission is not allowed for this assignment', 'resubmission blocked when not allowed');
select throws_ok($$ update public.assignment_submissions set score = 100 $$, '42501', null, 'student cannot set a score');
select throws_ok($$ insert into public.assignment_submissions (assignment_id, text_answer) values ('11111111-aaaa-0000-0000-000000000002', 'late') $$,
                 'P0001', 'The due date has passed', 'late submission blocked when late not allowed');
select throws_ok($$ insert into public.assignment_submissions (assignment_id, file_path) values ('11111111-aaaa-0000-0000-000000000001', 'someone-else/x/file.pdf') $$,
                 null, null, 'cannot point a submission at another folder');
select throws_ok($$ select public.grade_submission((select id from public.assignment_submissions limit 1), 100, 'self') $$,
                 '42501', null, 'student cannot grade');

-- Other student --------------------------------------------------------
set local request.jwt.claims = '{"sub":"a1111111-0000-0000-0000-000000000002","role":"authenticated"}';
select is((select count(*)::int from public.assignment_submissions), 0, 'other student cannot read submissions');
select is((select count(*)::int from public.assignments), 0, 'non-enrolled student cannot see assignments');

-- Teacher grades ---------------------------------------------------------
set local request.jwt.claims = '{"sub":"a1111111-0000-0000-0000-000000000003","role":"authenticated"}';
select is((select count(*)::int from public.notifications where type = 'submission_received'), 1, 'instructor notified of submission');
select lives_ok($$ select public.grade_submission((select id from public.assignment_submissions limit 1), 87.5, 'Good work') $$,
                'instructor grades submission');

set local request.jwt.claims = '{"sub":"a1111111-0000-0000-0000-000000000001","role":"authenticated"}';
select is((select count(*)::int from public.notifications where type = 'assignment_graded'), 1, 'student notified of grade');

select * from finish();
rollback;
