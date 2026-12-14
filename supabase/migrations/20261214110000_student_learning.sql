-- Phase 3: student learning – enrolments, lesson access, progress, notes,
-- bookmarks, private course resources.
-- Spec refs: 3 (enrolment, video lessons, progress), 5.1, 5.3, 6, 8.2, 10 (get-lesson-access, update-progress).

-------------------------------------------------------------------------------
-- Types
-------------------------------------------------------------------------------
create type public.enrollment_status as enum ('active', 'expired', 'revoked', 'refunded');
create type public.progress_status   as enum ('in_progress', 'completed');

-------------------------------------------------------------------------------
-- enrollments
-------------------------------------------------------------------------------
create table public.enrollments (
  id             uuid primary key default gen_random_uuid(),
  student_id     uuid not null references public.profiles (id) on delete restrict,
  course_id      uuid not null references public.courses (id) on delete restrict,
  order_item_id  uuid,                       -- FK added with orders in Phase 5
  status         public.enrollment_status not null default 'active',
  source         text not null default 'grant' check (source in ('purchase', 'free', 'grant')),
  enrolled_at    timestamptz not null default now(),
  expires_at     timestamptz,
  granted_by     uuid references public.profiles (id) on delete set null,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),
  constraint enrollments_expiry_after_start check (expires_at is null or expires_at > enrolled_at)
);

-- One active entitlement per student per course.
create unique index enrollments_one_active_idx on public.enrollments (student_id, course_id) where status = 'active';
create index enrollments_course_status_idx on public.enrollments (course_id, status);
create index enrollments_student_status_idx on public.enrollments (student_id, status);
create index enrollments_granted_by_idx on public.enrollments (granted_by);

create trigger enrollments_set_updated_at
  before update on public.enrollments
  for each row execute function public.set_updated_at();

-------------------------------------------------------------------------------
-- Access helpers
-------------------------------------------------------------------------------
create or replace function public.has_active_enrollment(_course_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.enrollments e
    join public.profiles p on p.id = e.student_id and p.status = 'active'
    where e.student_id = (select auth.uid())
      and e.course_id = _course_id
      and e.status = 'active'
      and (e.expires_at is null or e.expires_at > now())
  );
$$;

-- Single source of truth for "may the caller open this lesson?"
create or replace function public.can_access_lesson(_lesson_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.lessons l
    join public.course_sections s on s.id = l.section_id
    join public.courses c on c.id = s.course_id
    where l.id = _lesson_id
      and (
        public.is_admin()
        or public.is_course_instructor(c.id)
        or (
          c.status = 'published' and s.is_published and l.status = 'published'
          and (
            (l.is_preview and c.visibility <> 'private')
            or public.has_active_enrollment(c.id)
          )
        )
      )
  );
$$;

revoke execute on function public.has_active_enrollment(uuid) from public, anon;
revoke execute on function public.can_access_lesson(uuid) from public;
grant execute on function public.has_active_enrollment(uuid) to authenticated;
grant execute on function public.can_access_lesson(uuid) to anon, authenticated;

-- get-lesson-access (spec 10): returns playable content ONLY when allowed.
create or replace function public.get_lesson_content(_lesson_id uuid)
returns table (
  lesson_id uuid,
  course_id uuid,
  title text,
  lesson_type public.lesson_type,
  content_json jsonb,
  video_provider text,
  video_asset_id text,
  duration_seconds integer,
  is_preview boolean
)
language sql
stable
security definer
set search_path = ''
as $$
  select l.id, s.course_id, l.title, l.lesson_type, l.content_json, l.video_provider, l.video_asset_id,
         l.duration_seconds, l.is_preview
  from public.lessons l
  join public.course_sections s on s.id = l.section_id
  where l.id = _lesson_id
    and public.can_access_lesson(l.id);
$$;

revoke execute on function public.get_lesson_content(uuid) from public;
grant execute on function public.get_lesson_content(uuid) to anon, authenticated;

-- Curriculum for the player: all published lessons of a course the caller is
-- entitled to, with lock flags. Outline data only, no content.
create or replace function public.get_course_curriculum(_course_id uuid)
returns table (
  section_id uuid,
  section_title text,
  section_order integer,
  lesson_id uuid,
  lesson_title text,
  lesson_type public.lesson_type,
  lesson_order integer,
  duration_seconds integer,
  is_preview boolean,
  is_required boolean,
  can_access boolean
)
language sql
stable
security definer
set search_path = ''
as $$
  select s.id, s.title, s.sort_order, l.id, l.title, l.lesson_type, l.sort_order,
         l.duration_seconds, l.is_preview, l.is_required, public.can_access_lesson(l.id)
  from public.course_sections s
  join public.courses c on c.id = s.course_id
  join public.lessons l on l.section_id = s.id
  where s.course_id = _course_id
    and (
      (c.status = 'published' and c.visibility <> 'private' and s.is_published and l.status = 'published')
      or public.is_admin()
      or public.is_course_instructor(c.id)
    )
  order by s.sort_order, s.id, l.sort_order, l.id;
$$;

revoke execute on function public.get_course_curriculum(uuid) from public;
grant execute on function public.get_course_curriculum(uuid) to anon, authenticated;

-------------------------------------------------------------------------------
-- lesson_progress
-------------------------------------------------------------------------------
create table public.lesson_progress (
  id                     uuid primary key default gen_random_uuid(),
  student_id             uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  lesson_id              uuid not null references public.lessons (id) on delete cascade,
  status                 public.progress_status not null default 'in_progress',
  last_position_seconds  integer not null default 0 check (last_position_seconds between 0 and 86400),
  started_at             timestamptz not null default now(),
  completed_at           timestamptz,
  updated_at             timestamptz not null default now(),
  constraint lesson_progress_student_lesson_key unique (student_id, lesson_id),
  constraint lesson_progress_completed_at check ((status = 'completed') = (completed_at is not null))
);

create index lesson_progress_lesson_idx on public.lesson_progress (lesson_id);

create trigger lesson_progress_set_updated_at
  before update on public.lesson_progress
  for each row execute function public.set_updated_at();

-------------------------------------------------------------------------------
-- bookmarks
-------------------------------------------------------------------------------
create table public.bookmarks (
  id          uuid primary key default gen_random_uuid(),
  student_id  uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  lesson_id   uuid not null references public.lessons (id) on delete cascade,
  created_at  timestamptz not null default now(),
  constraint bookmarks_student_lesson_key unique (student_id, lesson_id)
);

create index bookmarks_lesson_idx on public.bookmarks (lesson_id);

-------------------------------------------------------------------------------
-- student_notes (one note per student per lesson)
-------------------------------------------------------------------------------
create table public.student_notes (
  id          uuid primary key default gen_random_uuid(),
  student_id  uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  lesson_id   uuid not null references public.lessons (id) on delete cascade,
  note_body   text not null default '' check (char_length(note_body) <= 20000),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  constraint student_notes_student_lesson_key unique (student_id, lesson_id)
);

create index student_notes_lesson_idx on public.student_notes (lesson_id);

create trigger student_notes_set_updated_at
  before update on public.student_notes
  for each row execute function public.set_updated_at();

-------------------------------------------------------------------------------
-- Privileges
-------------------------------------------------------------------------------
revoke all on public.enrollments, public.lesson_progress, public.bookmarks, public.student_notes from anon, authenticated;

grant select on public.enrollments to authenticated;   -- writes: trusted server only

grant select, delete on public.lesson_progress, public.bookmarks, public.student_notes to authenticated;
grant insert (lesson_id, status, last_position_seconds, completed_at) on public.lesson_progress to authenticated;
grant update (status, last_position_seconds, completed_at) on public.lesson_progress to authenticated;
grant insert (lesson_id) on public.bookmarks to authenticated;
grant insert (lesson_id, note_body) on public.student_notes to authenticated;
grant update (note_body) on public.student_notes to authenticated;

-------------------------------------------------------------------------------
-- RLS
-------------------------------------------------------------------------------
alter table public.enrollments     enable row level security;
alter table public.lesson_progress enable row level security;
alter table public.bookmarks       enable row level security;
alter table public.student_notes   enable row level security;

-- enrollments
create policy "enrollments: read own"
  on public.enrollments for select to authenticated
  using (student_id = (select auth.uid()));
create policy "enrollments: instructors read course enrolments"
  on public.enrollments for select to authenticated
  using (public.is_course_instructor(course_id));
create policy "enrollments: admins read all"
  on public.enrollments for select to authenticated
  using ((select public.is_admin()));

-- lesson_progress
create policy "lesson_progress: read own"
  on public.lesson_progress for select to authenticated
  using (student_id = (select auth.uid()));
create policy "lesson_progress: instructors read"
  on public.lesson_progress for select to authenticated
  using (exists (
    select 1 from public.lessons l join public.course_sections s on s.id = l.section_id
    where l.id = lesson_id and public.is_course_instructor(s.course_id)
  ));
create policy "lesson_progress: admins read"
  on public.lesson_progress for select to authenticated
  using ((select public.is_admin()));
create policy "lesson_progress: insert own when entitled"
  on public.lesson_progress for insert to authenticated
  with check (student_id = (select auth.uid()) and public.can_access_lesson(lesson_id));
create policy "lesson_progress: update own when entitled"
  on public.lesson_progress for update to authenticated
  using (student_id = (select auth.uid()))
  with check (student_id = (select auth.uid()) and public.can_access_lesson(lesson_id));
create policy "lesson_progress: delete own"
  on public.lesson_progress for delete to authenticated
  using (student_id = (select auth.uid()));

-- bookmarks
create policy "bookmarks: read own"
  on public.bookmarks for select to authenticated
  using (student_id = (select auth.uid()));
create policy "bookmarks: insert own when entitled"
  on public.bookmarks for insert to authenticated
  with check (student_id = (select auth.uid()) and public.can_access_lesson(lesson_id));
create policy "bookmarks: delete own"
  on public.bookmarks for delete to authenticated
  using (student_id = (select auth.uid()));

-- student_notes (private to the student)
create policy "student_notes: read own"
  on public.student_notes for select to authenticated
  using (student_id = (select auth.uid()));
create policy "student_notes: insert own when entitled"
  on public.student_notes for insert to authenticated
  with check (student_id = (select auth.uid()) and public.can_access_lesson(lesson_id));
create policy "student_notes: update own"
  on public.student_notes for update to authenticated
  using (student_id = (select auth.uid()))
  with check (student_id = (select auth.uid()) and public.can_access_lesson(lesson_id));
create policy "student_notes: delete own"
  on public.student_notes for delete to authenticated
  using (student_id = (select auth.uid()));

-- Entitled students may list a lesson's resources (metadata only; files are
-- served through short-lived signed URLs created by the server).
create policy "lesson_resources: entitled read"
  on public.lesson_resources for select to authenticated
  using (public.can_access_lesson(lesson_id));

-------------------------------------------------------------------------------
-- Storage: private course resources (signed URLs only)
-------------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit)
values ('course-resources', 'course-resources', false, 52428800)
on conflict (id) do nothing;

create policy "course-resources: admins insert"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'course-resources' and (select public.is_admin()));
create policy "course-resources: admins update"
  on storage.objects for update to authenticated
  using (bucket_id = 'course-resources' and (select public.is_admin()));
create policy "course-resources: admins delete"
  on storage.objects for delete to authenticated
  using (bucket_id = 'course-resources' and (select public.is_admin()));
-- No select policy: downloads go through server-created signed URLs after
-- an entitlement check.
