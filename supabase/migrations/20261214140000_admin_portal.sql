-- Phase 7: admin portal.
-- Spec refs: 1 (super admin), 2.6 (admin dashboard + modules), 5.1 (audit_logs),
-- 6 (roles granted only by trusted code; audit logs immutable, append-only),
-- 9 (reports), 14 (admin can operate the platform without the database console).
--
-- Rules enforced in the database:
--   * every admin_* function checks is_admin() itself; UI hiding is not relied on
--   * admin and super_admin roles can only be granted/revoked by a super admin
--   * nobody can remove their own admin access or deactivate themselves
--   * audit_logs are written only by triggers/definer functions; admins can
--     read them, nobody can update or delete them through the API
--   * orders/payments/coupons wait for Phase 5 (payments deferred)

-------------------------------------------------------------------------------
-- audit_logs
-------------------------------------------------------------------------------
create table public.audit_logs (
  id            uuid primary key default gen_random_uuid(),
  actor_id      uuid references public.profiles (id) on delete set null,
  action        text not null check (char_length(action) between 3 and 80),
  entity_type   text not null check (char_length(entity_type) between 2 and 40),
  entity_id     uuid,
  metadata_json jsonb not null default '{}'::jsonb,
  created_at    timestamptz not null default now()
);

comment on table public.audit_logs is 'Append-only history of privileged changes. Written by triggers/definer functions only.';

create index audit_logs_created_idx on public.audit_logs (created_at desc);
create index audit_logs_actor_idx on public.audit_logs (actor_id, created_at desc);
create index audit_logs_entity_idx on public.audit_logs (entity_type, entity_id);
create index audit_logs_action_idx on public.audit_logs (action, created_at desc);

revoke all on public.audit_logs from anon, authenticated;
grant select on public.audit_logs to authenticated;

alter table public.audit_logs enable row level security;

create policy "audit_logs: admins read"
  on public.audit_logs for select to authenticated
  using ((select public.is_admin()));

-- Internal writer. Not executable by API roles.
create or replace function public.audit_write(_action text, _entity_type text, _entity_id uuid, _meta jsonb)
returns void
language sql
security definer
set search_path = ''
as $$
  insert into public.audit_logs (actor_id, action, entity_type, entity_id, metadata_json)
  values (
    (select auth.uid()),
    _action,
    _entity_type,
    _entity_id,
    coalesce(_meta, '{}'::jsonb)
  );
$$;
revoke execute on function public.audit_write(text, text, uuid, jsonb) from public, anon, authenticated;

-------------------------------------------------------------------------------
-- Audit triggers. Changes made inside the app (a signed-in actor) are logged;
-- the sign-up trigger's default student role (no actor) is not.
-------------------------------------------------------------------------------
create or replace function public.audit_user_roles()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    return null;
  end if;
  if tg_op = 'INSERT' then
    perform public.audit_write('role.granted', 'user', new.user_id, jsonb_build_object('role', new.role));
  else
    perform public.audit_write('role.revoked', 'user', old.user_id, jsonb_build_object('role', old.role));
  end if;
  return null;
end;
$$;
create trigger user_roles_audit
  after insert or delete on public.user_roles
  for each row execute function public.audit_user_roles();

create or replace function public.audit_profiles_status()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.status is distinct from old.status then
    perform public.audit_write('user.status_changed', 'user', new.id,
      jsonb_build_object('from', old.status, 'to', new.status));
  end if;
  return null;
end;
$$;
create trigger profiles_audit_status
  after update of status on public.profiles
  for each row execute function public.audit_profiles_status();

create or replace function public.audit_enrollments()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    perform public.audit_write('enrollment.created', 'enrollment', new.id,
      jsonb_build_object('student_id', new.student_id, 'course_id', new.course_id, 'source', new.source,
                         'expires_at', new.expires_at));
  elsif new.status is distinct from old.status or new.expires_at is distinct from old.expires_at then
    perform public.audit_write('enrollment.updated', 'enrollment', new.id,
      jsonb_build_object('student_id', new.student_id, 'course_id', new.course_id,
                         'from', old.status, 'to', new.status, 'expires_at', new.expires_at));
  end if;
  return null;
end;
$$;
create trigger enrollments_audit
  after insert or update on public.enrollments
  for each row execute function public.audit_enrollments();

create or replace function public.audit_courses()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    perform public.audit_write('course.created', 'course', new.id, jsonb_build_object('title', new.title));
  elsif new.status is distinct from old.status then
    perform public.audit_write('course.status_changed', 'course', new.id,
      jsonb_build_object('title', new.title, 'from', old.status, 'to', new.status));
  end if;
  return null;
end;
$$;
create trigger courses_audit
  after insert or update on public.courses
  for each row execute function public.audit_courses();

create or replace function public.audit_course_instructors()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    perform public.audit_write('course.instructor_added', 'course', new.course_id,
      jsonb_build_object('instructor_id', new.instructor_id));
  else
    perform public.audit_write('course.instructor_removed', 'course', old.course_id,
      jsonb_build_object('instructor_id', old.instructor_id));
  end if;
  return null;
end;
$$;
create trigger course_instructors_audit
  after insert or delete on public.course_instructors
  for each row execute function public.audit_course_instructors();

create or replace function public.audit_categories()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    perform public.audit_write('category.created', 'category', new.id, jsonb_build_object('name', new.name));
  elsif tg_op = 'UPDATE' then
    perform public.audit_write('category.updated', 'category', new.id,
      jsonb_build_object('name', new.name, 'is_active', new.is_active));
  else
    perform public.audit_write('category.deleted', 'category', old.id, jsonb_build_object('name', old.name));
  end if;
  return null;
end;
$$;
create trigger categories_audit
  after insert or update or delete on public.categories
  for each row execute function public.audit_categories();

create or replace function public.audit_course_pricing()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' or new.price_minor is distinct from old.price_minor
     or new.sale_price_minor is distinct from old.sale_price_minor
     or new.is_active is distinct from old.is_active then
    perform public.audit_write('course.pricing_changed', 'course', new.course_id,
      jsonb_build_object('price_minor', new.price_minor, 'sale_price_minor', new.sale_price_minor, 'is_active', new.is_active));
  end if;
  return null;
end;
$$;
create trigger course_pricing_audit
  after insert or update on public.course_pricing
  for each row execute function public.audit_course_pricing();

revoke execute on function public.audit_user_roles(), public.audit_profiles_status(), public.audit_enrollments(),
  public.audit_courses(), public.audit_course_instructors(), public.audit_categories(), public.audit_course_pricing()
  from public, anon, authenticated;

-------------------------------------------------------------------------------
-- Users
-------------------------------------------------------------------------------
create or replace function public.admin_list_users(
  _search text default null,
  _role public.app_role default null,
  _status public.profile_status default null,
  _limit integer default 25,
  _offset integer default 0
)
returns table (
  id uuid, email text, full_name text, status public.profile_status, roles public.app_role[],
  created_at timestamptz, last_sign_in_at timestamptz, total_count bigint
)
language plpgsql
stable
security definer
set search_path = ''
as $$
#variable_conflict use_column
declare
  term text := nullif(trim(coalesce(_search, '')), '');
begin
  if not public.is_admin() then
    raise exception 'Only admins can list users' using errcode = '42501';
  end if;
  return query
  with base as (
    select p.id, u.email::text as email, p.full_name, p.status,
           coalesce((select array_agg(r.role order by r.role) from public.user_roles r where r.user_id = p.id),
                    '{}'::public.app_role[]) as roles,
           p.created_at, u.last_sign_in_at
    from public.profiles p
    join auth.users u on u.id = p.id
    where (term is null
           or p.full_name ilike '%' || term || '%'
           or u.email ilike '%' || term || '%')
      and (_status is null or p.status = _status)
      and (_role is null or exists (select 1 from public.user_roles r where r.user_id = p.id and r.role = _role))
  )
  select b.*, count(*) over () as total_count
  from base b
  order by b.created_at desc
  limit least(greatest(coalesce(_limit, 25), 1), 100)
  offset greatest(coalesce(_offset, 0), 0);
end;
$$;
revoke execute on function public.admin_list_users(text, public.app_role, public.profile_status, integer, integer) from public, anon;
grant execute on function public.admin_list_users(text, public.app_role, public.profile_status, integer, integer) to authenticated;

create or replace function public.admin_get_user(_user_id uuid)
returns table (
  id uuid, email text, full_name text, phone text, timezone text, status public.profile_status,
  roles public.app_role[], created_at timestamptz, last_sign_in_at timestamptz
)
language plpgsql
stable
security definer
set search_path = ''
as $$
#variable_conflict use_column
begin
  if not public.is_admin() then
    raise exception 'Only admins can view users' using errcode = '42501';
  end if;
  return query
  select p.id, u.email::text, p.full_name, p.phone, p.timezone, p.status,
         coalesce((select array_agg(r.role order by r.role) from public.user_roles r where r.user_id = p.id),
                  '{}'::public.app_role[]),
         p.created_at, u.last_sign_in_at
  from public.profiles p
  join auth.users u on u.id = p.id
  where p.id = _user_id;
end;
$$;
revoke execute on function public.admin_get_user(uuid) from public, anon;
grant execute on function public.admin_get_user(uuid) to authenticated;

create or replace function public.admin_set_role(_user_id uuid, _role public.app_role, _grant boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'Only admins can change roles' using errcode = '42501';
  end if;
  if _role in ('admin', 'super_admin') and not public.has_role('super_admin') then
    raise exception 'Only a super admin can change admin roles' using errcode = '42501';
  end if;
  if not exists (select 1 from public.profiles where id = _user_id) then
    raise exception 'User not found' using errcode = 'P0002';
  end if;

  if _grant then
    insert into public.user_roles (user_id, role, assigned_by)
    values (_user_id, _role, auth.uid())
    on conflict (user_id, role) do nothing;
    if found and _role = 'teacher' then
      perform public.notify(_user_id, 'role_granted', 'You now have teacher access',
        'Open the teacher portal to start building courses.', '/teacher/dashboard');
    end if;
  else
    if _user_id = auth.uid() and _role in ('admin', 'super_admin') then
      raise exception 'You cannot remove your own admin access' using errcode = 'P0001';
    end if;
    delete from public.user_roles where user_id = _user_id and role = _role;
  end if;
end;
$$;
revoke execute on function public.admin_set_role(uuid, public.app_role, boolean) from public, anon;
grant execute on function public.admin_set_role(uuid, public.app_role, boolean) to authenticated;

create or replace function public.admin_set_user_status(_user_id uuid, _status public.profile_status)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'Only admins can change account status' using errcode = '42501';
  end if;
  if _user_id = auth.uid() then
    raise exception 'You cannot change your own account status' using errcode = 'P0001';
  end if;
  if exists (select 1 from public.user_roles where user_id = _user_id and role in ('admin', 'super_admin'))
     and not public.has_role('super_admin') then
    raise exception 'Only a super admin can change an admin''s account status' using errcode = '42501';
  end if;
  update public.profiles set status = _status where id = _user_id;
  if not found then
    raise exception 'User not found' using errcode = 'P0002';
  end if;
end;
$$;
revoke execute on function public.admin_set_user_status(uuid, public.profile_status) from public, anon;
grant execute on function public.admin_set_user_status(uuid, public.profile_status) to authenticated;

-------------------------------------------------------------------------------
-- Enrolments (manual grants; paid enrolments arrive with Phase 5)
-------------------------------------------------------------------------------
create or replace function public.admin_grant_enrollment(_student_id uuid, _course_id uuid, _expires_at timestamptz default null)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  c public.courses;
  new_id uuid;
begin
  if not public.is_admin() then
    raise exception 'Only admins can grant enrolments' using errcode = '42501';
  end if;
  select * into c from public.courses where id = _course_id;
  if c.id is null then
    raise exception 'Course not found' using errcode = 'P0002';
  end if;
  if c.status = 'archived' then
    raise exception 'This course is archived' using errcode = 'P0001';
  end if;
  if not exists (select 1 from public.profiles where id = _student_id and status = 'active') then
    raise exception 'The user does not exist or is deactivated' using errcode = 'P0001';
  end if;
  if _expires_at is not null and _expires_at <= now() then
    raise exception 'The expiry date must be in the future' using errcode = '22023';
  end if;
  if exists (select 1 from public.enrollments where student_id = _student_id and course_id = _course_id and status = 'active') then
    raise exception 'This user is already enrolled in the course' using errcode = 'P0001';
  end if;

  insert into public.enrollments (student_id, course_id, status, source, expires_at, granted_by)
  values (_student_id, _course_id, 'active', 'grant', _expires_at, auth.uid())
  returning id into new_id;

  perform public.notify(_student_id, 'enrollment_granted', 'You have been enrolled: ' || c.title,
    null, '/student/courses');
  return new_id;
end;
$$;
revoke execute on function public.admin_grant_enrollment(uuid, uuid, timestamptz) from public, anon;
grant execute on function public.admin_grant_enrollment(uuid, uuid, timestamptz) to authenticated;

create or replace function public.admin_set_enrollment_status(_enrollment_id uuid, _status public.enrollment_status)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  e public.enrollments;
begin
  if not public.is_admin() then
    raise exception 'Only admins can change enrolments' using errcode = '42501';
  end if;
  if _status not in ('active', 'revoked') then
    raise exception 'Refunds and expiry are handled by payments and validity rules' using errcode = '22023';
  end if;
  select * into e from public.enrollments where id = _enrollment_id for update;
  if e.id is null then
    raise exception 'Enrolment not found' using errcode = 'P0002';
  end if;
  if e.status = _status then
    return;
  end if;
  if _status = 'active' then
    if exists (select 1 from public.enrollments
               where student_id = e.student_id and course_id = e.course_id and status = 'active' and id <> e.id) then
      raise exception 'The user already has an active enrolment for this course' using errcode = 'P0001';
    end if;
    if e.expires_at is not null and e.expires_at <= now() then
      raise exception 'This enrolment has expired; grant a new one instead' using errcode = 'P0001';
    end if;
  end if;
  update public.enrollments set status = _status where id = _enrollment_id;
end;
$$;
revoke execute on function public.admin_set_enrollment_status(uuid, public.enrollment_status) from public, anon;
grant execute on function public.admin_set_enrollment_status(uuid, public.enrollment_status) to authenticated;

-------------------------------------------------------------------------------
-- Courses
-------------------------------------------------------------------------------
create or replace function public.admin_set_course_status(_course_id uuid, _status public.course_status)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  c public.courses;
  missing text[];
  r record;
begin
  if not public.is_admin() then
    raise exception 'Only admins can change course status' using errcode = '42501';
  end if;
  select * into c from public.courses where id = _course_id for update;
  if c.id is null then
    raise exception 'Course not found' using errcode = 'P0002';
  end if;
  if c.status = _status then
    return;
  end if;
  -- Allowed: publish (from draft/in_review, when ready), archive (from any
  -- state), restore an archived course to draft, send in_review back to draft.
  if _status = 'published' then
    if c.status not in ('draft', 'in_review') then
      raise exception 'Restore the course to draft before publishing it again' using errcode = 'P0001';
    end if;
    missing := public.course_readiness(_course_id);
    if coalesce(array_length(missing, 1), 0) > 0 then
      raise exception 'Not ready to publish: %', array_to_string(missing, '; ') using errcode = 'P0001';
    end if;
  elsif _status = 'draft' then
    if c.status not in ('archived', 'in_review') then
      raise exception 'Only archived or in-review courses can go back to draft' using errcode = 'P0001';
    end if;
  elsif _status = 'in_review' then
    raise exception 'Teachers submit courses for review' using errcode = 'P0001';
  end if;

  update public.courses set status = _status where id = _course_id;

  if _status in ('published', 'archived') then
    for r in select instructor_id from public.course_instructors where course_id = _course_id loop
      perform public.notify(r.instructor_id,
        case when _status = 'published' then 'course_approved' else 'course_archived' end,
        case when _status = 'published' then 'Course published: ' else 'Course archived: ' end || c.title,
        null, '/teacher/courses/' || _course_id);
    end loop;
  end if;
end;
$$;
revoke execute on function public.admin_set_course_status(uuid, public.course_status) from public, anon;
grant execute on function public.admin_set_course_status(uuid, public.course_status) to authenticated;

create or replace function public.admin_set_course_instructor(_course_id uuid, _user_id uuid, _add boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  c public.courses;
begin
  if not public.is_admin() then
    raise exception 'Only admins can assign teachers' using errcode = '42501';
  end if;
  select * into c from public.courses where id = _course_id;
  if c.id is null then
    raise exception 'Course not found' using errcode = 'P0002';
  end if;
  if _add then
    if not exists (
      select 1 from public.user_roles ur join public.profiles p on p.id = ur.user_id
      where ur.user_id = _user_id and ur.role = 'teacher' and p.status = 'active'
    ) then
      raise exception 'Only active teachers can be assigned to a course' using errcode = 'P0001';
    end if;
    insert into public.course_instructors (course_id, instructor_id, sort_order)
    values (_course_id, _user_id,
            coalesce((select max(sort_order) + 1 from public.course_instructors where course_id = _course_id), 0))
    on conflict do nothing;
    if found then
      perform public.notify(_user_id, 'course_assigned', 'You were added as a teacher: ' || c.title,
        null, '/teacher/courses/' || _course_id);
    end if;
  else
    delete from public.course_instructors where course_id = _course_id and instructor_id = _user_id;
  end if;
end;
$$;
revoke execute on function public.admin_set_course_instructor(uuid, uuid, boolean) from public, anon;
grant execute on function public.admin_set_course_instructor(uuid, uuid, boolean) to authenticated;

-------------------------------------------------------------------------------
-- Announcements (in-app)
-------------------------------------------------------------------------------
create or replace function public.admin_send_announcement(_title text, _body text, _audience public.app_role default null)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  n integer;
begin
  if not public.is_admin() then
    raise exception 'Only admins can send announcements' using errcode = '42501';
  end if;
  if char_length(trim(coalesce(_title, ''))) < 3 then
    raise exception 'Give the announcement a title' using errcode = '22023';
  end if;

  insert into public.notifications (user_id, type, title, body, action_url)
  select p.id, 'announcement', left(trim(_title), 200), nullif(left(trim(coalesce(_body, '')), 2000), ''), null
  from public.profiles p
  where p.status = 'active'
    and (_audience is null or exists (select 1 from public.user_roles r where r.user_id = p.id and r.role = _audience));
  get diagnostics n = row_count;

  perform public.audit_write('announcement.sent', 'announcement', null,
    jsonb_build_object('title', left(trim(_title), 200), 'audience', coalesce(_audience::text, 'everyone'), 'recipients', n));
  return n;
end;
$$;
revoke execute on function public.admin_send_announcement(text, text, public.app_role) from public, anon;
grant execute on function public.admin_send_announcement(text, text, public.app_role) to authenticated;

-------------------------------------------------------------------------------
-- Reports. Completion = all required, published lessons completed.
-------------------------------------------------------------------------------
create or replace function public.admin_course_report(_from timestamptz default null, _to timestamptz default null)
returns table (
  course_id uuid, title text, status public.course_status, instructors text,
  new_enrollments integer, active_enrollments integer, avg_progress integer, completions integer,
  quiz_attempts integer, avg_quiz_percent integer, quiz_pass_rate integer,
  submissions integer, graded integer, pending_grading integer
)
language plpgsql
stable
security definer
set search_path = ''
as $$
#variable_conflict use_column
begin
  if not public.is_admin() then
    raise exception 'Only admins can view reports' using errcode = '42501';
  end if;
  return query
  select c.id, c.title, c.status,
         coalesce((select string_agg(nullif(p.full_name, ''), ', ' order by ci.sort_order)
                   from public.course_instructors ci join public.profiles p on p.id = ci.instructor_id
                   where ci.course_id = c.id), ''),
         (select count(*)::int from public.enrollments e
           where e.course_id = c.id
             and (_from is null or e.enrolled_at >= _from) and (_to is null or e.enrolled_at < _to)),
         coalesce(ro.active_n, 0),
         coalesce(ro.avg_pct, 0),
         coalesce(ro.done_n, 0),
         coalesce(qa.n, 0), coalesce(qa.avg_pct, 0), coalesce(qa.pass_pct, 0),
         coalesce(sb.n, 0), coalesce(sb.graded_n, 0), coalesce(sb.pending_n, 0)
  from public.courses c
  left join lateral (
    select count(*)::int as active_n,
           round(avg(r.progress_percent))::int as avg_pct,
           count(*) filter (where r.total_lessons > 0 and r.completed_lessons >= r.total_lessons)::int as done_n
    from public.get_course_roster(c.id) r
    where r.enrollment_status = 'active'
  ) ro on true
  left join lateral (
    select count(*)::int as n,
           round(avg(a.percentage))::int as avg_pct,
           case when count(*) = 0 then 0
                else round(count(*) filter (where a.passed) * 100.0 / count(*))::int end as pass_pct
    from public.quiz_attempts a join public.quizzes q on q.id = a.quiz_id
    where q.course_id = c.id and a.submitted_at is not null
      and (_from is null or a.submitted_at >= _from) and (_to is null or a.submitted_at < _to)
  ) qa on true
  left join lateral (
    select count(*)::int as n,
           count(*) filter (where s.status = 'graded')::int as graded_n,
           count(*) filter (where s.status = 'submitted')::int as pending_n
    from public.assignment_submissions s join public.assignments asg on asg.id = s.assignment_id
    where asg.course_id = c.id
      and (_from is null or s.submitted_at >= _from) and (_to is null or s.submitted_at < _to)
  ) sb on true
  order by c.status = 'published' desc, c.title;
end;
$$;
revoke execute on function public.admin_course_report(timestamptz, timestamptz) from public, anon;
grant execute on function public.admin_course_report(timestamptz, timestamptz) to authenticated;

create or replace function public.admin_teacher_report(_from timestamptz default null, _to timestamptz default null)
returns table (
  teacher_id uuid, full_name text, status public.profile_status, courses integer, published_courses integer,
  active_students integer, graded integer, pending_grading integer, live_classes integer
)
language plpgsql
stable
security definer
set search_path = ''
as $$
#variable_conflict use_column
begin
  if not public.is_admin() then
    raise exception 'Only admins can view reports' using errcode = '42501';
  end if;
  return query
  select p.id, p.full_name, p.status,
         (select count(*)::int from public.course_instructors ci where ci.instructor_id = p.id),
         (select count(*)::int from public.course_instructors ci join public.courses c on c.id = ci.course_id
           where ci.instructor_id = p.id and c.status = 'published'),
         (select count(distinct e.student_id)::int from public.enrollments e
           join public.course_instructors ci on ci.course_id = e.course_id
           where ci.instructor_id = p.id and e.status = 'active'),
         (select count(*)::int from public.assignment_submissions s
           where s.graded_by = p.id
             and (_from is null or s.graded_at >= _from) and (_to is null or s.graded_at < _to)),
         (select count(*)::int from public.assignment_submissions s
           join public.assignments a on a.id = s.assignment_id
           join public.course_instructors ci on ci.course_id = a.course_id
           where ci.instructor_id = p.id and s.status = 'submitted'),
         (select count(*)::int from public.live_classes lc
           where lc.instructor_id = p.id and lc.status <> 'cancelled'
             and (_from is null or lc.starts_at >= _from) and (_to is null or lc.starts_at < _to))
  from public.profiles p
  where exists (select 1 from public.user_roles r where r.user_id = p.id and r.role = 'teacher')
  order by p.full_name;
end;
$$;
revoke execute on function public.admin_teacher_report(timestamptz, timestamptz) from public, anon;
grant execute on function public.admin_teacher_report(timestamptz, timestamptz) to authenticated;

create or replace function public.admin_get_stats(_from timestamptz default null, _to timestamptz default null)
returns table (
  total_users integer, students integer, teachers integer, deactivated integer,
  active_learners integer, total_courses integer, published_courses integer, in_review integer,
  new_enrollments integer, active_enrollments integer, completion_rate integer
)
language plpgsql
stable
security definer
set search_path = ''
as $$
#variable_conflict use_column
begin
  if not public.is_admin() then
    raise exception 'Only admins can view platform stats' using errcode = '42501';
  end if;
  return query
  with roster as (
    select r.* from public.courses c cross join lateral public.get_course_roster(c.id) r
    where c.status = 'published' and r.enrollment_status = 'active'
  )
  select
    (select count(*)::int from public.profiles),
    (select count(*)::int from public.user_roles where role = 'student'),
    (select count(*)::int from public.user_roles where role = 'teacher'),
    (select count(*)::int from public.profiles where status = 'deactivated'),
    -- learners with lesson activity in the window (default: last 30 days)
    (select count(distinct lp.student_id)::int from public.lesson_progress lp
      where lp.updated_at >= coalesce(_from, now() - interval '30 days')
        and (_to is null or lp.updated_at < _to)),
    (select count(*)::int from public.courses),
    (select count(*)::int from public.courses where status = 'published'),
    (select count(*)::int from public.courses where status = 'in_review'),
    (select count(*)::int from public.enrollments e
      where (_from is null or e.enrolled_at >= _from) and (_to is null or e.enrolled_at < _to)),
    (select count(*)::int from public.enrollments where status = 'active'),
    (select case when count(*) = 0 then 0
                 else round(count(*) filter (where total_lessons > 0 and completed_lessons >= total_lessons) * 100.0
                            / count(*))::int end
       from roster);
end;
$$;
revoke execute on function public.admin_get_stats(timestamptz, timestamptz) from public, anon;
grant execute on function public.admin_get_stats(timestamptz, timestamptz) to authenticated;
