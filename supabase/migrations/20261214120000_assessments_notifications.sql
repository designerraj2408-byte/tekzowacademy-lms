-- Phase 4: assessments (assignments + quizzes), grading, notifications.
-- Spec refs: 3 (assignments, quizzes, notifications), 5.1, 5.3, 6, 8.4, 10.
-- Rules enforced in the database:
--   * students never read quiz answer keys (no grant on quiz_questions;
--     attempts keep a server-side snapshot that clients cannot select)
--   * quiz scoring happens in SQL (submit_quiz_attempt)
--   * students cannot set scores/feedback; grading goes through grade_submission()
--   * due dates / late policy / resubmission rules are enforced by trigger

-------------------------------------------------------------------------------
-- Types
-------------------------------------------------------------------------------
create type public.submission_status as enum ('submitted', 'graded');
create type public.question_type     as enum ('single', 'multiple', 'true_false');

-------------------------------------------------------------------------------
-- Notifications (+ internal helper used by triggers)
-------------------------------------------------------------------------------
create table public.notifications (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references public.profiles (id) on delete cascade,
  type        text not null check (char_length(type) <= 40),
  title       text not null check (char_length(title) <= 200),
  body        text check (body is null or char_length(body) <= 2000),
  action_url  text check (action_url is null or (action_url like '/%' and action_url not like '//%')),
  read_at     timestamptz,
  created_at  timestamptz not null default now()
);

create index notifications_user_created_idx on public.notifications (user_id, created_at desc);
create index notifications_user_unread_idx on public.notifications (user_id) where read_at is null;

create or replace function public.notify(_user_id uuid, _type text, _title text, _body text, _url text)
returns void
language sql
security definer
set search_path = ''
as $$
  insert into public.notifications (user_id, type, title, body, action_url)
  values (_user_id, _type, left(_title, 200), left(_body, 2000), _url);
$$;
revoke execute on function public.notify(uuid, text, text, text, text) from public, anon, authenticated;

-------------------------------------------------------------------------------
-- Assignments
-------------------------------------------------------------------------------
create table public.assignments (
  id                  uuid primary key default gen_random_uuid(),
  course_id           uuid not null references public.courses (id) on delete restrict,
  section_id          uuid references public.course_sections (id) on delete set null,
  lesson_id           uuid references public.lessons (id) on delete set null,
  title               text not null check (char_length(title) between 3 and 160),
  instructions        text not null default '' check (char_length(instructions) <= 20000),
  due_at              timestamptz,
  allow_late          boolean not null default true,
  max_score           integer not null default 100 check (max_score between 1 and 1000),
  allowed_file_types  text[] not null default array['pdf', 'zip', 'png', 'jpg', 'jpeg', 'docx', 'pptx', 'txt'],
  max_file_size       bigint not null default 10485760 check (max_file_size between 1024 and 52428800),
  allow_text          boolean not null default true,
  allow_resubmission  boolean not null default false,
  is_published        boolean not null default false,
  created_by          uuid references public.profiles (id) on delete set null,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now()
);

create index assignments_course_idx on public.assignments (course_id, is_published);
create index assignments_lesson_idx on public.assignments (lesson_id);
create index assignments_section_idx on public.assignments (section_id);
create index assignments_created_by_idx on public.assignments (created_by);

create trigger assignments_set_updated_at
  before update on public.assignments
  for each row execute function public.set_updated_at();

create table public.assignment_submissions (
  id             uuid primary key default gen_random_uuid(),
  assignment_id  uuid not null references public.assignments (id) on delete restrict,
  student_id     uuid not null default auth.uid() references public.profiles (id) on delete restrict,
  text_answer    text check (text_answer is null or char_length(text_answer) <= 50000),
  file_path      text check (file_path is null or char_length(file_path) <= 512),
  file_name      text check (file_name is null or char_length(file_name) <= 255),
  file_size      bigint check (file_size is null or file_size >= 0),
  status         public.submission_status not null default 'submitted',
  is_late        boolean not null default false,
  submission_count integer not null default 1,
  score          numeric(7,2),
  feedback       text check (feedback is null or char_length(feedback) <= 10000),
  submitted_at   timestamptz not null default now(),
  graded_by      uuid references public.profiles (id) on delete set null,
  graded_at      timestamptz,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),
  constraint assignment_submissions_one_per_student unique (assignment_id, student_id),
  constraint assignment_submissions_has_content check (
    coalesce(char_length(trim(text_answer)), 0) > 0 or file_path is not null
  ),
  constraint assignment_submissions_graded check (
    (status = 'graded') = (score is not null and graded_at is not null)
  )
);

create index assignment_submissions_student_idx on public.assignment_submissions (student_id);
create index assignment_submissions_status_idx on public.assignment_submissions (status, submitted_at);
create index assignment_submissions_graded_by_idx on public.assignment_submissions (graded_by);

-- Student writes: enforce due date, late policy and resubmission rules, and
-- reset any previous grade on a resubmission.
create or replace function public.assignment_submissions_enforce()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  a public.assignments;
begin
  -- grade_submission() sets this flag for its own UPDATE.
  if current_setting('app.grading', true) = 'on' then
    return new;
  end if;

  select * into a from public.assignments where id = new.assignment_id;
  if a.id is null or not a.is_published then
    raise exception 'Assignment is not open' using errcode = '42501';
  end if;

  if new.file_path is not null
     and new.file_path not like (new.student_id::text || '/' || new.assignment_id::text || '/%') then
    raise exception 'Invalid file path' using errcode = '42501';
  end if;
  if not a.allow_text and coalesce(trim(new.text_answer), '') <> '' then
    raise exception 'This assignment accepts files only' using errcode = '22023';
  end if;

  new.is_late := a.due_at is not null and now() > a.due_at;
  if new.is_late and not a.allow_late then
    raise exception 'The due date has passed' using errcode = 'P0001';
  end if;

  if tg_op = 'UPDATE' then
    if not a.allow_resubmission then
      raise exception 'Resubmission is not allowed for this assignment' using errcode = 'P0001';
    end if;
    new.student_id := old.student_id;
    new.assignment_id := old.assignment_id;
    new.submission_count := old.submission_count + 1;
  else
    new.submission_count := 1;
  end if;

  new.status := 'submitted';
  new.score := null;
  new.feedback := null;
  new.graded_by := null;
  new.graded_at := null;
  new.submitted_at := now();
  new.updated_at := now();
  return new;
end;
$$;

create trigger assignment_submissions_enforce
  before insert or update on public.assignment_submissions
  for each row execute function public.assignment_submissions_enforce();

-- Notify course instructors of a new/updated submission.
create or replace function public.assignment_submissions_notify_instructors()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  a public.assignments;
  student_name text;
  r record;
begin
  if current_setting('app.grading', true) = 'on' then
    return null;
  end if;
  select * into a from public.assignments where id = new.assignment_id;
  select full_name into student_name from public.profiles where id = new.student_id;
  for r in select instructor_id from public.course_instructors where course_id = a.course_id loop
    perform public.notify(r.instructor_id, 'submission_received',
      'New submission: ' || a.title,
      coalesce(nullif(student_name, ''), 'A student') || ' submitted work for grading.',
      '/teacher/submissions/' || new.id);
  end loop;
  return null;
end;
$$;

create trigger assignment_submissions_notify_instructors
  after insert or update on public.assignment_submissions
  for each row execute function public.assignment_submissions_notify_instructors();

-- grade-submission (spec 10)
create or replace function public.grade_submission(_submission_id uuid, _score numeric, _feedback text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  s public.assignment_submissions;
  a public.assignments;
begin
  select * into s from public.assignment_submissions where id = _submission_id for update;
  if s.id is null then
    raise exception 'Submission not found' using errcode = 'P0002';
  end if;
  select * into a from public.assignments where id = s.assignment_id;
  if not (public.is_admin() or public.is_course_instructor(a.course_id)) then
    raise exception 'Not allowed to grade this submission' using errcode = '42501';
  end if;
  if _score is null or _score < 0 or _score > a.max_score then
    raise exception 'Score must be between 0 and %', a.max_score using errcode = '22023';
  end if;

  perform set_config('app.grading', 'on', true);
  update public.assignment_submissions
     set score = round(_score, 2),
         feedback = nullif(left(trim(coalesce(_feedback, '')), 10000), ''),
         status = 'graded',
         graded_by = auth.uid(),
         graded_at = now(),
         updated_at = now()
   where id = _submission_id;
  perform set_config('app.grading', 'off', true);

  perform public.notify(s.student_id, 'assignment_graded',
    'Your assignment was graded: ' || a.title,
    'Score: ' || round(_score, 2)::text || ' / ' || a.max_score::text,
    '/student/assignments/' || a.id);
end;
$$;

revoke execute on function public.grade_submission(uuid, numeric, text) from public, anon;
grant execute on function public.grade_submission(uuid, numeric, text) to authenticated;

-------------------------------------------------------------------------------
-- Quizzes
-------------------------------------------------------------------------------
create table public.quizzes (
  id                  uuid primary key default gen_random_uuid(),
  course_id           uuid not null references public.courses (id) on delete restrict,
  lesson_id           uuid references public.lessons (id) on delete set null,
  title               text not null check (char_length(title) between 3 and 160),
  instructions        text not null default '' check (char_length(instructions) <= 5000),
  time_limit_seconds  integer check (time_limit_seconds is null or time_limit_seconds between 60 and 14400),
  pass_percentage     integer not null default 60 check (pass_percentage between 0 and 100),
  max_attempts        integer check (max_attempts is null or max_attempts between 1 and 100),
  shuffle_questions   boolean not null default false,
  is_published        boolean not null default false,
  created_by          uuid references public.profiles (id) on delete set null,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now()
);

create index quizzes_course_idx on public.quizzes (course_id, is_published);
create index quizzes_lesson_idx on public.quizzes (lesson_id);
create index quizzes_created_by_idx on public.quizzes (created_by);

create trigger quizzes_set_updated_at
  before update on public.quizzes
  for each row execute function public.set_updated_at();

create table public.quiz_questions (
  id                   uuid primary key default gen_random_uuid(),
  quiz_id              uuid not null references public.quizzes (id) on delete cascade,
  question_type        public.question_type not null default 'single',
  prompt               text not null check (char_length(prompt) between 1 and 5000),
  -- [{"id":"a","text":"..."}, ...]
  options_json         jsonb not null default '[]'::jsonb check (jsonb_typeof(options_json) = 'array'),
  -- ["a"] or ["a","c"]
  correct_answer_json  jsonb not null default '[]'::jsonb check (jsonb_typeof(correct_answer_json) = 'array'),
  explanation          text check (explanation is null or char_length(explanation) <= 5000),
  points               integer not null default 1 check (points between 0 and 100),
  sort_order           integer not null default 0,
  created_at           timestamptz not null default now(),
  updated_at           timestamptz not null default now()
);

create index quiz_questions_quiz_order_idx on public.quiz_questions (quiz_id, sort_order);

create trigger quiz_questions_set_updated_at
  before update on public.quiz_questions
  for each row execute function public.set_updated_at();

create table public.quiz_attempts (
  id                 uuid primary key default gen_random_uuid(),
  quiz_id            uuid not null references public.quizzes (id) on delete restrict,
  student_id         uuid not null references public.profiles (id) on delete restrict,
  attempt_number     integer not null check (attempt_number >= 1),
  question_snapshot  jsonb not null,   -- includes answer keys: never granted to clients
  answers_json       jsonb not null default '{}'::jsonb,
  score              numeric(7,2),
  max_score          numeric(7,2),
  percentage         numeric(5,2),
  passed             boolean,
  started_at         timestamptz not null default now(),
  expires_at         timestamptz,
  submitted_at       timestamptz,
  constraint quiz_attempts_number_key unique (quiz_id, student_id, attempt_number)
);

create index quiz_attempts_student_idx on public.quiz_attempts (student_id, quiz_id);
create unique index quiz_attempts_one_open_idx on public.quiz_attempts (quiz_id, student_id) where submitted_at is null;

-- Helper: may the caller take/see this quiz?
create or replace function public.can_access_quiz(_quiz_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.quizzes q
    where q.id = _quiz_id
      and (
        public.is_admin() or public.is_course_instructor(q.course_id)
        or (q.is_published and public.has_active_enrollment(q.course_id))
      )
  );
$$;
revoke execute on function public.can_access_quiz(uuid) from public, anon;
grant execute on function public.can_access_quiz(uuid) to authenticated;

-- Safe question payload (no answers) from a snapshot.
create or replace function public.quiz_safe_questions(_snapshot jsonb)
returns jsonb
language sql
immutable
set search_path = ''
as $$
  select coalesce(jsonb_agg(q - 'correct' - 'explanation' order by ord), '[]'::jsonb)
  from jsonb_array_elements(_snapshot) with ordinality as t(q, ord);
$$;

-- start-quiz-attempt (spec 10): resumes an open attempt or starts a new one.
create or replace function public.start_quiz_attempt(_quiz_id uuid)
returns table (attempt_id uuid, attempt_number integer, expires_at timestamptz, questions jsonb, title text, instructions text)
language plpgsql
security definer
set search_path = ''
as $$
#variable_conflict use_column
declare
  q public.quizzes;
  uid uuid := auth.uid();
  open_attempt public.quiz_attempts;
  used integer;
  snap jsonb;
  new_id uuid;
  new_num integer;
  exp timestamptz;
begin
  if uid is null then
    raise exception 'Not signed in' using errcode = '42501';
  end if;
  select * into q from public.quizzes where id = _quiz_id;
  if q.id is null or not public.can_access_quiz(_quiz_id) or not q.is_published then
    raise exception 'Quiz not available' using errcode = '42501';
  end if;

  select * into open_attempt from public.quiz_attempts a
   where a.quiz_id = _quiz_id and a.student_id = uid and a.submitted_at is null;
  if open_attempt.id is not null and (open_attempt.expires_at is null or open_attempt.expires_at > now()) then
    return query select open_attempt.id, open_attempt.attempt_number, open_attempt.expires_at,
                        public.quiz_safe_questions(open_attempt.question_snapshot), q.title, q.instructions;
    return;
  end if;
  if open_attempt.id is not null then
    -- Timed out without submitting: close and score it as-is.
    perform public.submit_quiz_attempt(open_attempt.id, open_attempt.answers_json);
  end if;

  select count(*) into used from public.quiz_attempts a where a.quiz_id = _quiz_id and a.student_id = uid;
  if q.max_attempts is not null and used >= q.max_attempts then
    raise exception 'No attempts left' using errcode = 'P0001';
  end if;

  select coalesce(jsonb_agg(jsonb_build_object(
           'id', qq.id,
           'type', qq.question_type,
           'prompt', qq.prompt,
           'options', qq.options_json,
           'points', qq.points,
           'correct', qq.correct_answer_json,
           'explanation', qq.explanation
         ) order by case when q.shuffle_questions then random() else qq.sort_order end, qq.id), '[]'::jsonb)
    into snap
    from public.quiz_questions qq where qq.quiz_id = _quiz_id;

  if jsonb_array_length(snap) = 0 then
    raise exception 'This quiz has no questions yet' using errcode = 'P0001';
  end if;

  new_num := used + 1;
  exp := case when q.time_limit_seconds is null then null else now() + make_interval(secs => q.time_limit_seconds) end;
  insert into public.quiz_attempts (quiz_id, student_id, attempt_number, question_snapshot, expires_at)
  values (_quiz_id, uid, new_num, snap, exp)
  returning id into new_id;

  return query select new_id, new_num, exp, public.quiz_safe_questions(snap), q.title, q.instructions;
end;
$$;

revoke execute on function public.start_quiz_attempt(uuid) from public, anon;
grant execute on function public.start_quiz_attempt(uuid) to authenticated;

-- submit-quiz-attempt (spec 10): scores on the server.
-- single/true_false: exact match; multiple: exact set match (all-or-nothing).
create or replace function public.submit_quiz_attempt(_attempt_id uuid, _answers jsonb)
returns table (score numeric, max_score numeric, percentage numeric, passed boolean)
language plpgsql
security definer
set search_path = ''
as $$
#variable_conflict use_column
declare
  a public.quiz_attempts;
  q public.quizzes;
  answers jsonb := coalesce(_answers, '{}'::jsonb);
  total numeric := 0;
  got numeric := 0;
  item jsonb;
  given jsonb;
  pct numeric;
  ok boolean;
begin
  select * into a from public.quiz_attempts where id = _attempt_id for update;
  if a.id is null or a.student_id is distinct from auth.uid() then
    raise exception 'Attempt not found' using errcode = '42501';
  end if;
  if a.submitted_at is not null then
    return query select a.score, a.max_score, a.percentage, a.passed;
    return;
  end if;
  if jsonb_typeof(answers) <> 'object' then
    answers := '{}'::jsonb;
  end if;
  -- 60s grace for network latency; after that, unsaved answers are ignored.
  if a.expires_at is not null and now() > a.expires_at + interval '60 seconds' then
    answers := a.answers_json;
  end if;

  select * into q from public.quizzes where id = a.quiz_id;

  for item in select * from jsonb_array_elements(a.question_snapshot) loop
    total := total + (item ->> 'points')::numeric;
    given := answers -> (item ->> 'id');
    if given is null or jsonb_typeof(given) <> 'array' then
      continue;
    end if;
    select coalesce(array_agg(x order by x), '{}') = coalesce((select array_agg(y order by y) from jsonb_array_elements_text(item -> 'correct') y), '{}')
      into ok
      from (select distinct x from jsonb_array_elements_text(given) x) d;
    if ok and jsonb_array_length(item -> 'correct') > 0 then
      got := got + (item ->> 'points')::numeric;
    end if;
  end loop;

  pct := case when total > 0 then round(got * 100 / total, 2) else 0 end;

  update public.quiz_attempts
     set answers_json = answers, score = got, max_score = total, percentage = pct,
         passed = pct >= q.pass_percentage, submitted_at = now()
   where id = _attempt_id;

  return query select got, total, pct, pct >= q.pass_percentage;
end;
$$;

revoke execute on function public.submit_quiz_attempt(uuid, jsonb) from public, anon;
grant execute on function public.submit_quiz_attempt(uuid, jsonb) to authenticated;

-- Autosave answers during an open attempt (no scoring).
create or replace function public.save_quiz_answers(_attempt_id uuid, _answers jsonb)
returns void
language sql
security definer
set search_path = ''
as $$
  update public.quiz_attempts
     set answers_json = case when jsonb_typeof(_answers) = 'object' then _answers else answers_json end
   where id = _attempt_id and student_id = auth.uid() and submitted_at is null
     and (expires_at is null or expires_at > now());
$$;
revoke execute on function public.save_quiz_answers(uuid, jsonb) from public, anon;
grant execute on function public.save_quiz_answers(uuid, jsonb) to authenticated;

-- Read-only: an open attempt for the taking screen (no answer keys). Never
-- starts an attempt, so page views/prefetches have no side effects.
create or replace function public.get_open_attempt(_attempt_id uuid)
returns table (attempt_id uuid, quiz_id uuid, attempt_number integer, expires_at timestamptz, questions jsonb, answers jsonb, title text, instructions text, submitted boolean)
language sql
stable
security definer
set search_path = ''
as $$
  select a.id, a.quiz_id, a.attempt_number, a.expires_at, public.quiz_safe_questions(a.question_snapshot),
         a.answers_json, q.title, q.instructions, a.submitted_at is not null
  from public.quiz_attempts a
  join public.quizzes q on q.id = a.quiz_id
  where a.id = _attempt_id and a.student_id = auth.uid();
$$;
revoke execute on function public.get_open_attempt(uuid) from public, anon;
grant execute on function public.get_open_attempt(uuid) to authenticated;

-- Review AFTER submission: answer keys and explanations become visible.
create or replace function public.get_attempt_review(_attempt_id uuid)
returns table (quiz_id uuid, questions jsonb, answers jsonb, score numeric, max_score numeric, percentage numeric, passed boolean, submitted_at timestamptz)
language sql
stable
security definer
set search_path = ''
as $$
  select a.quiz_id, a.question_snapshot, a.answers_json, a.score, a.max_score, a.percentage, a.passed, a.submitted_at
  from public.quiz_attempts a
  join public.quizzes q on q.id = a.quiz_id
  where a.id = _attempt_id
    and a.submitted_at is not null
    and (a.student_id = auth.uid() or public.is_admin() or public.is_course_instructor(q.course_id));
$$;
revoke execute on function public.get_attempt_review(uuid) from public, anon;
grant execute on function public.get_attempt_review(uuid) to authenticated;

-------------------------------------------------------------------------------
-- Notify on new enrolment
-------------------------------------------------------------------------------
create or replace function public.enrollments_notify()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  t text;
begin
  if new.status = 'active' then
    select title into t from public.courses where id = new.course_id;
    perform public.notify(new.student_id, 'enrolled', 'You''re enrolled: ' || coalesce(t, 'course'),
      'Start learning whenever you''re ready.', '/student/learn/' || new.course_id);
  end if;
  return null;
end;
$$;

create trigger enrollments_notify
  after insert on public.enrollments
  for each row execute function public.enrollments_notify();

-------------------------------------------------------------------------------
-- Privileges
-------------------------------------------------------------------------------
revoke all on public.notifications, public.assignments, public.assignment_submissions,
              public.quizzes, public.quiz_questions, public.quiz_attempts from anon, authenticated;

grant select, delete on public.notifications to authenticated;
grant update (read_at) on public.notifications to authenticated;

grant select on public.assignments, public.quizzes to authenticated;
grant insert, update, delete on public.assignments, public.quizzes, public.quiz_questions to authenticated; -- RLS: admins
grant select on public.quiz_questions to authenticated;                                                       -- RLS: admins/instructors only

grant select on public.assignment_submissions to authenticated;
grant insert (assignment_id, text_answer, file_path, file_name, file_size) on public.assignment_submissions to authenticated;
grant update (text_answer, file_path, file_name, file_size) on public.assignment_submissions to authenticated;

-- Attempts: everything except the answer-key snapshot.
grant select (id, quiz_id, student_id, attempt_number, answers_json, score, max_score, percentage, passed, started_at, expires_at, submitted_at)
  on public.quiz_attempts to authenticated;

-------------------------------------------------------------------------------
-- RLS
-------------------------------------------------------------------------------
alter table public.notifications          enable row level security;
alter table public.assignments            enable row level security;
alter table public.assignment_submissions enable row level security;
alter table public.quizzes                enable row level security;
alter table public.quiz_questions         enable row level security;
alter table public.quiz_attempts          enable row level security;

create policy "notifications: own" on public.notifications for select to authenticated
  using (user_id = (select auth.uid()));
create policy "notifications: mark own read" on public.notifications for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "notifications: delete own" on public.notifications for delete to authenticated
  using (user_id = (select auth.uid()));

create policy "assignments: enrolled read published" on public.assignments for select to authenticated
  using (is_published and public.has_active_enrollment(course_id));
create policy "assignments: instructors read" on public.assignments for select to authenticated
  using (public.is_course_instructor(course_id));
create policy "assignments: admins all" on public.assignments for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

create policy "submissions: read own" on public.assignment_submissions for select to authenticated
  using (student_id = (select auth.uid()));
create policy "submissions: instructors read" on public.assignment_submissions for select to authenticated
  using (exists (select 1 from public.assignments a where a.id = assignment_id and public.is_course_instructor(a.course_id)));
create policy "submissions: admins read" on public.assignment_submissions for select to authenticated
  using ((select public.is_admin()));
create policy "submissions: insert own when enrolled" on public.assignment_submissions for insert to authenticated
  with check (
    student_id = (select auth.uid())
    and exists (select 1 from public.assignments a where a.id = assignment_id and a.is_published and public.has_active_enrollment(a.course_id))
  );
create policy "submissions: resubmit own" on public.assignment_submissions for update to authenticated
  using (student_id = (select auth.uid()))
  with check (
    student_id = (select auth.uid())
    and exists (select 1 from public.assignments a where a.id = assignment_id and a.is_published and public.has_active_enrollment(a.course_id))
  );

create policy "quizzes: enrolled read published" on public.quizzes for select to authenticated
  using (is_published and public.has_active_enrollment(course_id));
create policy "quizzes: instructors read" on public.quizzes for select to authenticated
  using (public.is_course_instructor(course_id));
create policy "quizzes: admins all" on public.quizzes for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

create policy "quiz_questions: instructors read" on public.quiz_questions for select to authenticated
  using (exists (select 1 from public.quizzes q where q.id = quiz_id and public.is_course_instructor(q.course_id)));
create policy "quiz_questions: admins all" on public.quiz_questions for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

create policy "quiz_attempts: read own" on public.quiz_attempts for select to authenticated
  using (student_id = (select auth.uid()));
create policy "quiz_attempts: instructors read" on public.quiz_attempts for select to authenticated
  using (exists (select 1 from public.quizzes q where q.id = quiz_id and public.is_course_instructor(q.course_id)));
create policy "quiz_attempts: admins read" on public.quiz_attempts for select to authenticated
  using ((select public.is_admin()));
-- No client insert/update on attempts: start/submit functions only.

-- Teachers see basic profile data of students enrolled in their courses
-- (needed for rosters and grading).
create policy "profiles: instructors read enrolled students"
  on public.profiles for select to authenticated
  using (exists (
    select 1 from public.enrollments e
    where e.student_id = profiles.id and public.is_course_instructor(e.course_id)
  ));

-------------------------------------------------------------------------------
-- Storage: private assignment uploads  <student_id>/<assignment_id>/<file>
-------------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit)
values ('assignment-submissions', 'assignment-submissions', false, 52428800)
on conflict (id) do nothing;

create policy "assignment-submissions: student reads own"
  on storage.objects for select to authenticated
  using (bucket_id = 'assignment-submissions' and (storage.foldername(name))[1] = (select auth.uid())::text);
-- Uploads use server-issued signed upload URLs; reviewers get signed read URLs.
