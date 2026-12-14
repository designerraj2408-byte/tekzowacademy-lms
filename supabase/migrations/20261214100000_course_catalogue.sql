-- Phase 2: course content model + public catalogue.
-- Spec refs: 4 (content model), 5.1, 5.2, 5.3 (course-thumbnails bucket), 6.
-- Writes are admin-only for now; teacher authoring policies arrive in Phase 6.
-- Lesson CONTENT (content_json, video ids) is never readable through the
-- public API: column grants exclude it. Entitled access is served by the
-- server after an entitlement check (Phase 3, get-lesson-access).

-------------------------------------------------------------------------------
-- Types
-------------------------------------------------------------------------------
create type public.course_level      as enum ('beginner', 'intermediate', 'professional');
create type public.course_format     as enum ('self_paced', 'live', 'hybrid');
create type public.course_status     as enum ('draft', 'in_review', 'published', 'archived');
create type public.course_visibility as enum ('public', 'unlisted', 'private');
create type public.lesson_type       as enum ('video', 'article', 'resource', 'quiz', 'assignment', 'live_class', 'embed');
create type public.lesson_status     as enum ('draft', 'published');
create type public.access_type       as enum ('lifetime', 'fixed_validity');

-------------------------------------------------------------------------------
-- courses
-------------------------------------------------------------------------------
create table public.courses (
  id                uuid primary key default gen_random_uuid(),
  category_id       uuid not null references public.categories (id) on delete restrict,
  title             text not null check (char_length(title) between 3 and 160),
  slug              text not null unique check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$' and char_length(slug) <= 120),
  short_description text not null default '' check (char_length(short_description) <= 300),
  description       text not null default '' check (char_length(description) <= 20000),
  outcomes          text[] not null default '{}',
  prerequisites     text[] not null default '{}',
  faq               jsonb not null default '[]'::jsonb check (jsonb_typeof(faq) = 'array'),
  level             public.course_level not null default 'beginner',
  format            public.course_format not null default 'self_paced',
  language          text not null default 'English' check (char_length(language) <= 40),
  thumbnail_path    text check (thumbnail_path is null or char_length(thumbnail_path) <= 512),
  preview_video_id  text check (preview_video_id is null or char_length(preview_video_id) <= 200),
  status            public.course_status not null default 'draft',
  visibility        public.course_visibility not null default 'public',
  duration_minutes  integer check (duration_minutes is null or duration_minutes between 0 and 100000),
  published_at      timestamptz,
  created_by        uuid references public.profiles (id) on delete set null,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now(),
  search            tsvector generated always as (
    setweight(to_tsvector('english'::regconfig, coalesce(title, '')), 'A') ||
    setweight(to_tsvector('english'::regconfig, coalesce(short_description, '')), 'B')
  ) stored,
  constraint courses_published_has_date check (status <> 'published' or published_at is not null)
);

create index courses_status_visibility_idx on public.courses (status, visibility, published_at desc);
create index courses_category_idx on public.courses (category_id);
create index courses_level_idx on public.courses (level);
create index courses_created_by_idx on public.courses (created_by);
create index courses_search_idx on public.courses using gin (search);

create trigger courses_set_updated_at
  before update on public.courses
  for each row execute function public.set_updated_at();

-- Stamp published_at the first time a course is published.
create or replace function public.courses_stamp_published_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.status = 'published' and new.published_at is null then
    new.published_at := now();
  end if;
  return new;
end;
$$;

create trigger courses_stamp_published_at
  before insert or update of status on public.courses
  for each row execute function public.courses_stamp_published_at();

-------------------------------------------------------------------------------
-- course_instructors
-------------------------------------------------------------------------------
create table public.course_instructors (
  course_id     uuid not null references public.courses (id) on delete cascade,
  instructor_id uuid not null references public.profiles (id) on delete restrict,
  sort_order    integer not null default 0,
  created_at    timestamptz not null default now(),
  primary key (course_id, instructor_id)
);

create index course_instructors_instructor_idx on public.course_instructors (instructor_id);

-------------------------------------------------------------------------------
-- course_pricing (money in minor units, e.g. paise)
-------------------------------------------------------------------------------
create table public.course_pricing (
  id                uuid primary key default gen_random_uuid(),
  course_id         uuid not null references public.courses (id) on delete restrict,
  price_minor       bigint not null check (price_minor >= 0),
  sale_price_minor  bigint check (sale_price_minor is null or (sale_price_minor >= 0 and sale_price_minor <= price_minor)),
  currency          char(3) not null default 'INR' check (currency ~ '^[A-Z]{3}$'),
  access_type       public.access_type not null default 'lifetime',
  validity_days     integer check (validity_days is null or validity_days > 0),
  is_active         boolean not null default true,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now(),
  constraint course_pricing_validity check (
    (access_type = 'lifetime' and validity_days is null) or
    (access_type = 'fixed_validity' and validity_days is not null)
  )
);

-- One active offer per course in the catalogue.
create unique index course_pricing_one_active_idx on public.course_pricing (course_id) where is_active;

create trigger course_pricing_set_updated_at
  before update on public.course_pricing
  for each row execute function public.set_updated_at();

-------------------------------------------------------------------------------
-- course_sections / lessons / lesson_resources
-------------------------------------------------------------------------------
create table public.course_sections (
  id            uuid primary key default gen_random_uuid(),
  course_id     uuid not null references public.courses (id) on delete cascade,
  title         text not null check (char_length(title) between 1 and 160),
  description   text check (description is null or char_length(description) <= 2000),
  sort_order    integer not null default 0,
  is_published  boolean not null default false,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

create index course_sections_course_order_idx on public.course_sections (course_id, sort_order);

create trigger course_sections_set_updated_at
  before update on public.course_sections
  for each row execute function public.set_updated_at();

create table public.lessons (
  id                uuid primary key default gen_random_uuid(),
  section_id        uuid not null references public.course_sections (id) on delete cascade,
  title             text not null check (char_length(title) between 1 and 160),
  lesson_type       public.lesson_type not null default 'video',
  content_json      jsonb not null default '{}'::jsonb,
  video_provider    text check (video_provider is null or char_length(video_provider) <= 40),
  video_asset_id    text check (video_asset_id is null or char_length(video_asset_id) <= 200),
  duration_seconds  integer check (duration_seconds is null or duration_seconds >= 0),
  is_preview        boolean not null default false,
  is_required       boolean not null default true,
  sort_order        integer not null default 0,
  status            public.lesson_status not null default 'draft',
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);

create index lessons_section_order_idx on public.lessons (section_id, sort_order);

create trigger lessons_set_updated_at
  before update on public.lessons
  for each row execute function public.set_updated_at();

create table public.lesson_resources (
  id               uuid primary key default gen_random_uuid(),
  lesson_id        uuid not null references public.lessons (id) on delete cascade,
  title            text not null check (char_length(title) between 1 and 160),
  storage_path     text check (storage_path is null or char_length(storage_path) <= 512),
  external_url     text check (external_url is null or external_url ~ '^https://'),
  file_size        bigint check (file_size is null or file_size >= 0),
  mime_type        text check (mime_type is null or char_length(mime_type) <= 120),
  is_downloadable  boolean not null default false,
  sort_order       integer not null default 0,
  created_at       timestamptz not null default now(),
  constraint lesson_resources_has_target check (storage_path is not null or external_url is not null)
);

create index lesson_resources_lesson_idx on public.lesson_resources (lesson_id, sort_order);

-------------------------------------------------------------------------------
-- Helpers
-------------------------------------------------------------------------------
create or replace function public.is_course_published(_course_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.courses c
    where c.id = _course_id and c.status = 'published' and c.visibility <> 'private'
  );
$$;

create or replace function public.is_course_instructor(_course_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.course_instructors ci
    where ci.course_id = _course_id and ci.instructor_id = (select auth.uid())
  ) and public.has_role('teacher');
$$;

revoke execute on function public.is_course_published(uuid) from public;
revoke execute on function public.is_course_instructor(uuid) from public, anon;
grant execute on function public.is_course_published(uuid) to anon, authenticated;
grant execute on function public.is_course_instructor(uuid) to authenticated;

-- Public instructor names for published courses only (profiles stay private).
create or replace function public.get_course_instructors(_course_ids uuid[])
returns table (course_id uuid, instructor_id uuid, full_name text, avatar_path text, sort_order integer)
language sql
stable
security definer
set search_path = ''
as $$
  select ci.course_id, p.id, p.full_name, p.avatar_path, ci.sort_order
  from public.course_instructors ci
  join public.profiles p on p.id = ci.instructor_id
  join public.courses c on c.id = ci.course_id
  where ci.course_id = any (_course_ids)
    and c.status = 'published' and c.visibility <> 'private'
  order by ci.sort_order, p.full_name;
$$;

revoke execute on function public.get_course_instructors(uuid[]) from public;
grant execute on function public.get_course_instructors(uuid[]) to anon, authenticated;

-------------------------------------------------------------------------------
-- Privileges
-------------------------------------------------------------------------------
revoke all on public.courses, public.course_instructors, public.course_pricing,
              public.course_sections, public.lessons, public.lesson_resources
  from anon, authenticated;

grant select on public.courses, public.course_instructors, public.course_pricing, public.course_sections
  to anon, authenticated;

-- Lesson outline columns only. content_json / video_provider / video_asset_id
-- are deliberately NOT granted.
grant select (id, section_id, title, lesson_type, duration_seconds, is_preview, is_required, sort_order, status, created_at, updated_at)
  on public.lessons to anon, authenticated;

-- Resources are served via the server with signed URLs (Phase 3).
grant select on public.lesson_resources to authenticated;

-- Admin writes (RLS narrows to admins).
grant insert, update, delete on public.courses, public.course_instructors, public.course_pricing,
                                public.course_sections, public.lesson_resources to authenticated;
grant insert (section_id, title, lesson_type, content_json, video_provider, video_asset_id, duration_seconds, is_preview, is_required, sort_order, status),
      update (section_id, title, lesson_type, content_json, video_provider, video_asset_id, duration_seconds, is_preview, is_required, sort_order, status),
      delete
  on public.lessons to authenticated;

-------------------------------------------------------------------------------
-- RLS
-------------------------------------------------------------------------------
alter table public.courses            enable row level security;
alter table public.course_instructors enable row level security;
alter table public.course_pricing     enable row level security;
alter table public.course_sections    enable row level security;
alter table public.lessons            enable row level security;
alter table public.lesson_resources   enable row level security;

-- courses
create policy "courses: public read published"
  on public.courses for select to anon, authenticated
  using (status = 'published' and visibility <> 'private');
create policy "courses: instructors read own"
  on public.courses for select to authenticated
  using ((select public.is_course_instructor(id)));
create policy "courses: admins read all"
  on public.courses for select to authenticated
  using ((select public.is_admin()));
create policy "courses: admins write"
  on public.courses for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

-- course_instructors
create policy "course_instructors: public read for published"
  on public.course_instructors for select to anon, authenticated
  using (public.is_course_published(course_id));
create policy "course_instructors: instructors read own"
  on public.course_instructors for select to authenticated
  using (instructor_id = (select auth.uid()));
create policy "course_instructors: admins all"
  on public.course_instructors for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

-- course_pricing
create policy "course_pricing: public read active for published"
  on public.course_pricing for select to anon, authenticated
  using (is_active and public.is_course_published(course_id));
create policy "course_pricing: instructors read own"
  on public.course_pricing for select to authenticated
  using (public.is_course_instructor(course_id));
create policy "course_pricing: admins all"
  on public.course_pricing for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

-- course_sections
create policy "course_sections: public read published"
  on public.course_sections for select to anon, authenticated
  using (is_published and public.is_course_published(course_id));
create policy "course_sections: instructors read own"
  on public.course_sections for select to authenticated
  using (public.is_course_instructor(course_id));
create policy "course_sections: admins all"
  on public.course_sections for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

-- lessons (outline only, see grants)
create policy "lessons: public read published outline"
  on public.lessons for select to anon, authenticated
  using (
    status = 'published' and exists (
      select 1 from public.course_sections s
      where s.id = section_id and s.is_published and public.is_course_published(s.course_id)
    )
  );
create policy "lessons: instructors read own"
  on public.lessons for select to authenticated
  using (exists (
    select 1 from public.course_sections s
    where s.id = section_id and public.is_course_instructor(s.course_id)
  ));
create policy "lessons: admins all"
  on public.lessons for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

-- lesson_resources
create policy "lesson_resources: instructors read own"
  on public.lesson_resources for select to authenticated
  using (exists (
    select 1 from public.lessons l join public.course_sections s on s.id = l.section_id
    where l.id = lesson_id and public.is_course_instructor(s.course_id)
  ));
create policy "lesson_resources: admins all"
  on public.lesson_resources for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

-------------------------------------------------------------------------------
-- Public catalogue view (security_invoker: underlying RLS applies)
-------------------------------------------------------------------------------
create view public.course_catalog
with (security_invoker = on) as
select
  c.id,
  c.slug,
  c.title,
  c.short_description,
  c.level,
  c.format,
  c.language,
  c.thumbnail_path,
  c.duration_minutes,
  c.published_at,
  c.search,
  cat.id   as category_id,
  cat.slug as category_slug,
  cat.name as category_name,
  p.id as pricing_id,
  p.price_minor,
  p.sale_price_minor,
  coalesce(p.sale_price_minor, p.price_minor) as effective_price_minor,
  p.currency,
  (
    select count(*)::int
    from public.lessons l
    join public.course_sections s on s.id = l.section_id
    where s.course_id = c.id and s.is_published and l.status = 'published'
  ) as lesson_count
from public.courses c
join public.categories cat on cat.id = c.category_id and cat.is_active
left join public.course_pricing p on p.course_id = c.id and p.is_active
where c.status = 'published' and c.visibility = 'public';

grant select on public.course_catalog to anon, authenticated;

-------------------------------------------------------------------------------
-- Storage: course thumbnails (public read, admin write)
-------------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('course-thumbnails', 'course-thumbnails', true, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

create policy "course-thumbnails: admins insert"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'course-thumbnails' and (select public.is_admin()));
create policy "course-thumbnails: admins update"
  on storage.objects for update to authenticated
  using (bucket_id = 'course-thumbnails' and (select public.is_admin()));
create policy "course-thumbnails: admins delete"
  on storage.objects for delete to authenticated
  using (bucket_id = 'course-thumbnails' and (select public.is_admin()));
