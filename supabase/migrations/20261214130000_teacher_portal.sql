-- Phase 6: teacher portal.
-- Spec refs: 2.5, 4 (live_classes), 6 (teachers manage assigned courses),
-- 8.3 (teacher publishing), 18 (teacher draft + admin approval at launch).
--
-- Rules enforced in the database:
--   * teachers create courses only through create_course_draft() and become
--     the course's instructor; they can edit courses they instruct
--   * teachers cannot publish/archive: draft -> in_review via
--     submit_course_for_review(); only admins approve (review_course())
--   * teachers manage sections, lessons, resources, assignments, quizzes and
--     live classes of their own courses only
--   * pricing of a published course is admin-only
--   * rosters expose enrolled students' names and progress, never emails

-------------------------------------------------------------------------------
-- Helpers
-------------------------------------------------------------------------------
create or replace function public.slugify(_text text)
returns text
language sql
immutable
set search_path = ''
as $$
  select coalesce(
    nullif(left(trim(both '-' from regexp_replace(lower(coalesce(_text, '')), '[^a-z0-9]+', '-', 'g')), 80), ''),
    'course'
  );
$$;

-- Course id a lesson belongs to (for policies on lesson children).
create or replace function public.lesson_course_id(_lesson_id uuid)
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select s.course_id from public.lessons l join public.course_sections s on s.id = l.section_id where l.id = _lesson_id;
$$;
revoke execute on function public.lesson_course_id(uuid) from public, anon;
grant execute on function public.lesson_course_id(uuid) to authenticated;

create or replace function public.section_course_id(_section_id uuid)
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select course_id from public.course_sections where id = _section_id;
$$;
revoke execute on function public.section_course_id(uuid) from public, anon;
grant execute on function public.section_course_id(uuid) to authenticated;

-------------------------------------------------------------------------------
-- Course creation + review workflow
-------------------------------------------------------------------------------
create or replace function public.create_course_draft(_title text, _category_id uuid)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  new_id uuid;
  base text;
begin
  if uid is null or not (public.has_role('teacher') or public.is_admin()) then
    raise exception 'Only teachers can create courses' using errcode = '42501';
  end if;
  if char_length(trim(coalesce(_title, ''))) < 3 then
    raise exception 'Title must be at least 3 characters' using errcode = '22023';
  end if;
  if not exists (select 1 from public.categories where id = _category_id and is_active) then
    raise exception 'Choose a category' using errcode = '22023';
  end if;

  base := public.slugify(_title);
  insert into public.courses (category_id, title, slug, status, created_by)
  values (_category_id, left(trim(_title), 160), base || '-' || substr(md5(gen_random_uuid()::text), 1, 6), 'draft', uid)
  returning id into new_id;

  insert into public.course_instructors (course_id, instructor_id) values (new_id, uid);
  return new_id;
end;
$$;
revoke execute on function public.create_course_draft(text, uuid) from public, anon;
grant execute on function public.create_course_draft(text, uuid) to authenticated;

-- Non-admin edits to a course: no publishing, no tampering with audit fields.
create or replace function public.courses_guard_instructor_edits()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  -- Trusted server code (service role), admins and the workflow functions.
  if (select auth.uid()) is null or public.is_admin() or current_setting('app.course_workflow', true) = 'on' then
    return new;
  end if;

  if new.status is distinct from old.status and not (old.status = 'in_review' and new.status = 'draft') then
    raise exception 'Only an admin can publish or archive a course' using errcode = '42501';
  end if;
  if new.created_by is distinct from old.created_by or new.published_at is distinct from old.published_at then
    raise exception 'These fields cannot be changed' using errcode = '42501';
  end if;
  if old.published_at is not null and new.slug is distinct from old.slug then
    raise exception 'The URL of a published course cannot change' using errcode = 'P0001';
  end if;
  if old.status = 'published' and new.visibility is distinct from old.visibility then
    raise exception 'Ask an admin to change the visibility of a published course' using errcode = 'P0001';
  end if;
  return new;
end;
$$;

create trigger courses_guard_instructor_edits
  before update on public.courses
  for each row execute function public.courses_guard_instructor_edits();

-- What a course needs before review. Returns a list of problems (empty = ready).
create or replace function public.course_readiness(_course_id uuid)
returns text[]
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  c public.courses;
  problems text[] := '{}';
begin
  select * into c from public.courses where id = _course_id;
  if c.id is null then
    return array['Course not found'];
  end if;
  if not (public.is_admin() or public.is_course_instructor(_course_id)) then
    raise exception 'Not allowed' using errcode = '42501';
  end if;
  if char_length(trim(c.short_description)) < 20 then
    problems := array_append(problems, 'Add a short description (at least 20 characters)');
  end if;
  if char_length(trim(c.description)) < 50 then
    problems := array_append(problems, 'Add a full description (at least 50 characters)');
  end if;
  if coalesce(array_length(c.outcomes, 1), 0) = 0 then
    problems := array_append(problems, 'Add at least one learning outcome');
  end if;
  if c.thumbnail_path is null then
    problems := array_append(problems, 'Upload a thumbnail');
  end if;
  if not exists (
    select 1 from public.course_sections s join public.lessons l on l.section_id = s.id
    where s.course_id = _course_id and s.is_published and l.status = 'published'
  ) then
    problems := array_append(problems, 'Publish at least one section with a published lesson');
  end if;
  if exists (
    select 1 from public.course_sections s join public.lessons l on l.section_id = s.id
    where s.course_id = _course_id and s.is_published and l.status = 'published'
      and l.lesson_type = 'video' and (l.video_asset_id is null or l.video_provider is null)
  ) then
    problems := array_append(problems, 'Every published video lesson needs a video');
  end if;
  if not exists (select 1 from public.course_pricing p where p.course_id = _course_id and p.is_active) then
    problems := array_append(problems, 'Set the price (use 0 for a free course)');
  end if;
  return problems;
end;
$$;
revoke execute on function public.course_readiness(uuid) from public, anon;
grant execute on function public.course_readiness(uuid) to authenticated;

create or replace function public.submit_course_for_review(_course_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  c public.courses;
  problems text[];
  r record;
begin
  select * into c from public.courses where id = _course_id for update;
  if c.id is null or not public.is_course_instructor(_course_id) then
    raise exception 'Not allowed' using errcode = '42501';
  end if;
  if c.status <> 'draft' then
    raise exception 'Only draft courses can be submitted for review' using errcode = 'P0001';
  end if;
  problems := public.course_readiness(_course_id);
  if array_length(problems, 1) > 0 then
    raise exception 'Not ready for review: %', array_to_string(problems, '; ') using errcode = 'P0001';
  end if;

  perform set_config('app.course_workflow', 'on', true);
  update public.courses set status = 'in_review' where id = _course_id;
  perform set_config('app.course_workflow', 'off', true);

  for r in select distinct user_id from public.user_roles where role in ('admin', 'super_admin') loop
    perform public.notify(r.user_id, 'course_review_requested', 'Course submitted for review: ' || c.title,
      'A teacher has submitted a course for approval.', '/admin/reviews');
  end loop;
end;
$$;
revoke execute on function public.submit_course_for_review(uuid) from public, anon;
grant execute on function public.submit_course_for_review(uuid) to authenticated;

-- Admin decision: approve (publish) or send back to draft with a note.
create or replace function public.review_course(_course_id uuid, _approve boolean, _note text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  c public.courses;
  r record;
begin
  if not public.is_admin() then
    raise exception 'Only admins can review courses' using errcode = '42501';
  end if;
  select * into c from public.courses where id = _course_id for update;
  if c.id is null then
    raise exception 'Course not found' using errcode = 'P0002';
  end if;
  if c.status <> 'in_review' then
    raise exception 'This course is not waiting for review' using errcode = 'P0001';
  end if;

  update public.courses set status = case when _approve then 'published'::public.course_status else 'draft'::public.course_status end
   where id = _course_id;

  for r in select instructor_id from public.course_instructors where course_id = _course_id loop
    perform public.notify(r.instructor_id,
      case when _approve then 'course_approved' else 'course_changes_requested' end,
      case when _approve then 'Course published: ' else 'Changes requested: ' end || c.title,
      nullif(left(trim(coalesce(_note, '')), 2000), ''),
      '/teacher/courses/' || _course_id);
  end loop;
end;
$$;
revoke execute on function public.review_course(uuid, boolean, text) from public, anon;
grant execute on function public.review_course(uuid, boolean, text) to authenticated;

-------------------------------------------------------------------------------
-- Instructor write policies on course content
-------------------------------------------------------------------------------
create policy "courses: instructors update own"
  on public.courses for update to authenticated
  using ((select public.is_course_instructor(id)))
  with check ((select public.is_course_instructor(id)));

create policy "course_sections: instructors write own"
  on public.course_sections for all to authenticated
  using (public.is_course_instructor(course_id))
  with check (public.is_course_instructor(course_id));

create policy "lessons: instructors write own"
  on public.lessons for all to authenticated
  using (public.is_course_instructor(public.section_course_id(section_id)))
  with check (public.is_course_instructor(public.section_course_id(section_id)));

create policy "lesson_resources: instructors write own"
  on public.lesson_resources for all to authenticated
  using (public.is_course_instructor(public.lesson_course_id(lesson_id)))
  with check (public.is_course_instructor(public.lesson_course_id(lesson_id)));

-- Price changes on a published course need an admin.
create policy "course_pricing: instructors write unpublished"
  on public.course_pricing for all to authenticated
  using (
    public.is_course_instructor(course_id)
    and exists (select 1 from public.courses c where c.id = course_id and c.status <> 'published')
  )
  with check (
    public.is_course_instructor(course_id)
    and exists (select 1 from public.courses c where c.id = course_id and c.status <> 'published')
  );

create policy "assignments: instructors write own"
  on public.assignments for all to authenticated
  using (public.is_course_instructor(course_id))
  with check (public.is_course_instructor(course_id));

create policy "quizzes: instructors write own"
  on public.quizzes for all to authenticated
  using (public.is_course_instructor(course_id))
  with check (public.is_course_instructor(course_id));

create policy "quiz_questions: instructors write own"
  on public.quiz_questions for all to authenticated
  using (exists (select 1 from public.quizzes q where q.id = quiz_id and public.is_course_instructor(q.course_id)))
  with check (exists (select 1 from public.quizzes q where q.id = quiz_id and public.is_course_instructor(q.course_id)));

-- Assignments/quizzes may only point at a lesson/section of their own course.
create or replace function public.assessment_same_course()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.lesson_id is not null and public.lesson_course_id(new.lesson_id) is distinct from new.course_id then
    raise exception 'The lesson belongs to a different course' using errcode = '22023';
  end if;
  -- Nested: quizzes have no section_id, and PL/pgSQL resolves every field in one expression.
  if tg_table_name = 'assignments' then
    if new.section_id is not null and public.section_course_id(new.section_id) is distinct from new.course_id then
      raise exception 'The section belongs to a different course' using errcode = '22023';
    end if;
  end if;
  return new;
end;
$$;

create trigger assignments_same_course before insert or update on public.assignments
  for each row execute function public.assessment_same_course();
create trigger quizzes_same_course before insert or update on public.quizzes
  for each row execute function public.assessment_same_course();

-------------------------------------------------------------------------------
-- Roster + teaching stats
-------------------------------------------------------------------------------
create or replace function public.get_course_roster(_course_id uuid)
returns table (
  student_id uuid, full_name text, enrollment_status public.enrollment_status, enrolled_at timestamptz,
  expires_at timestamptz, completed_lessons integer, total_lessons integer, progress_percent integer,
  last_activity timestamptz
)
language sql
stable
security definer
set search_path = ''
as $$
  with req as (
    select l.id
    from public.lessons l join public.course_sections s on s.id = l.section_id
    where s.course_id = _course_id and s.is_published and l.status = 'published' and l.is_required
  ), total as (select count(*)::int as n from req)
  select e.student_id, p.full_name, e.status, e.enrolled_at, e.expires_at,
         coalesce(done.n, 0), total.n,
         case when total.n = 0 then 0 else round(coalesce(done.n, 0) * 100.0 / total.n)::int end,
         act.last_at
  from public.enrollments e
  join public.profiles p on p.id = e.student_id
  cross join total
  left join lateral (
    select count(*)::int as n from public.lesson_progress lp
    where lp.student_id = e.student_id and lp.status = 'completed' and lp.lesson_id in (select id from req)
  ) done on true
  left join lateral (
    select max(lp.updated_at) as last_at from public.lesson_progress lp
    join public.lessons l on l.id = lp.lesson_id join public.course_sections s on s.id = l.section_id
    where lp.student_id = e.student_id and s.course_id = _course_id
  ) act on true
  where e.course_id = _course_id
    and (public.is_admin() or public.is_course_instructor(_course_id))
  order by e.enrolled_at desc;
$$;
revoke execute on function public.get_course_roster(uuid) from public, anon;
grant execute on function public.get_course_roster(uuid) to authenticated;

create or replace function public.get_teacher_stats()
returns table (course_count integer, student_count integer, avg_completion integer, to_grade integer)
language sql
stable
security definer
set search_path = ''
as $$
  with mine as (
    select ci.course_id from public.course_instructors ci
    where ci.instructor_id = auth.uid() and public.has_role('teacher')
  ), roster as (
    select r.* from mine m cross join lateral public.get_course_roster(m.course_id) r
    where r.enrollment_status = 'active'
  )
  select (select count(*)::int from mine),
         (select count(distinct student_id)::int from roster),
         (select round(avg(progress_percent))::int from roster),
         (select count(*)::int from public.assignment_submissions s
            join public.assignments a on a.id = s.assignment_id
           where s.status = 'submitted' and a.course_id in (select course_id from mine));
$$;
revoke execute on function public.get_teacher_stats() from public, anon;
grant execute on function public.get_teacher_stats() to authenticated;

-------------------------------------------------------------------------------
-- Live classes
-------------------------------------------------------------------------------
create type public.live_class_status as enum ('scheduled', 'cancelled', 'completed');

create table public.live_classes (
  id               uuid primary key default gen_random_uuid(),
  course_id        uuid not null references public.courses (id) on delete restrict,
  instructor_id    uuid not null default auth.uid() references public.profiles (id) on delete restrict,
  title            text not null check (char_length(title) between 3 and 160),
  description      text not null default '' check (char_length(description) <= 5000),
  starts_at        timestamptz not null,
  ends_at          timestamptz not null,
  timezone         text not null default 'Asia/Kolkata' check (char_length(timezone) between 1 and 64),
  meeting_provider text not null default 'other' check (meeting_provider in ('zoom', 'google_meet', 'teams', 'other')),
  meeting_url      text not null check (meeting_url ~ '^https://' and char_length(meeting_url) <= 1000),
  status           public.live_class_status not null default 'scheduled',
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  constraint live_classes_time_order check (ends_at > starts_at),
  constraint live_classes_max_length check (ends_at - starts_at <= interval '12 hours')
);

create index live_classes_course_start_idx on public.live_classes (course_id, starts_at);
create index live_classes_instructor_idx on public.live_classes (instructor_id);

create trigger live_classes_set_updated_at
  before update on public.live_classes
  for each row execute function public.set_updated_at();

-- Tell enrolled students about new / cancelled / moved classes.
create or replace function public.live_classes_notify()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  title text;
  body text;
  kind text;
  r record;
begin
  if tg_op = 'INSERT' and new.status = 'scheduled' then
    kind := 'live_class_scheduled'; title := 'Live class scheduled: ' || new.title;
  elsif tg_op = 'UPDATE' and new.status = 'cancelled' and old.status <> 'cancelled' then
    kind := 'live_class_cancelled'; title := 'Live class cancelled: ' || new.title;
  elsif tg_op = 'UPDATE' and new.status = 'scheduled' and new.starts_at is distinct from old.starts_at then
    kind := 'live_class_rescheduled'; title := 'Live class moved: ' || new.title;
  else
    return null;
  end if;
  body := 'Starts ' || to_char(new.starts_at at time zone new.timezone, 'DD Mon YYYY, HH24:MI') || ' (' || new.timezone || ')';
  for r in
    select e.student_id from public.enrollments e
    where e.course_id = new.course_id and e.status = 'active' and (e.expires_at is null or e.expires_at > now())
  loop
    perform public.notify(r.student_id, kind, title, body, '/student/live-classes');
  end loop;
  return null;
end;
$$;

create trigger live_classes_notify
  after insert or update on public.live_classes
  for each row execute function public.live_classes_notify();

revoke all on public.live_classes from anon, authenticated;
grant select on public.live_classes to authenticated;
grant insert (course_id, title, description, starts_at, ends_at, timezone, meeting_provider, meeting_url, status),
      update (title, description, starts_at, ends_at, timezone, meeting_provider, meeting_url, status),
      delete
  on public.live_classes to authenticated;

alter table public.live_classes enable row level security;

create policy "live_classes: enrolled read" on public.live_classes for select to authenticated
  using (public.has_active_enrollment(course_id));
create policy "live_classes: instructors all" on public.live_classes for all to authenticated
  using (public.is_course_instructor(course_id))
  with check (public.is_course_instructor(course_id) and instructor_id = (select auth.uid()));
create policy "live_classes: admins all" on public.live_classes for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));
