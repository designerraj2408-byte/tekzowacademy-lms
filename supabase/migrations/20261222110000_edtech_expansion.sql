-- Tekzow Academy: EdTech expansion
-- Learning paths, admin-managed testimonials and home stats, wishlist,
-- live-class attendance and recordings, public instructor profiles,
-- course skills, and richer catalogue data (modules, ratings).

-- ===========================================================================
-- Courses: skills covered
-- ===========================================================================
alter table public.courses
  add column if not exists skills text[] not null default '{}';

-- ===========================================================================
-- Instructor public profile fields (editable by the user themselves)
-- ===========================================================================
alter table public.profiles
  add column if not exists headline         text not null default '' check (char_length(headline) <= 120),
  add column if not exists bio              text not null default '' check (char_length(bio) <= 2000),
  add column if not exists expertise        text[] not null default '{}',
  add column if not exists years_experience smallint check (years_experience is null or years_experience between 0 and 60);

grant update (headline, bio, expertise, years_experience) on public.profiles to authenticated;

-- Public instructor directory: anyone teaching at least one published course.
create or replace function public.get_public_instructors(_id uuid default null)
returns table (
  id uuid, full_name text, avatar_path text, headline text, bio text,
  expertise text[], years_experience smallint, course_count integer
)
language sql
stable
security definer
set search_path = ''
as $$
  select p.id, p.full_name, p.avatar_path, p.headline, p.bio, p.expertise, p.years_experience,
         count(distinct c.id)::int
  from public.profiles p
  join public.course_instructors ci on ci.instructor_id = p.id
  join public.courses c on c.id = ci.course_id and c.status = 'published' and c.visibility = 'public'
  where p.status = 'active' and (_id is null or p.id = _id)
  group by p.id
  order by count(distinct c.id) desc, p.full_name;
$$;
revoke execute on function public.get_public_instructors(uuid) from public;
grant execute on function public.get_public_instructors(uuid) to anon, authenticated;

-- Published course ids taught by an instructor (for the profile page).
create or replace function public.get_instructor_course_ids(_instructor_id uuid)
returns setof uuid
language sql
stable
security definer
set search_path = ''
as $$
  select c.id from public.course_instructors ci
  join public.courses c on c.id = ci.course_id and c.status = 'published' and c.visibility = 'public'
  where ci.instructor_id = _instructor_id;
$$;
revoke execute on function public.get_instructor_course_ids(uuid) from public;
grant execute on function public.get_instructor_course_ids(uuid) to anon, authenticated;

-- ===========================================================================
-- Catalogue view: add module count and rating summary (columns appended)
-- ===========================================================================
create or replace view public.course_catalog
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
  ) as lesson_count,
  (select count(*)::int from public.course_sections s where s.course_id = c.id and s.is_published) as module_count,
  r.average as rating_avg,
  coalesce(r.total, 0) as rating_count
from public.courses c
join public.categories cat on cat.id = c.category_id and cat.is_active
left join public.course_pricing p on p.course_id = c.id and p.is_active
left join lateral public.get_course_rating_summary(c.id) r on true
where c.status = 'published' and c.visibility = 'public';

grant select on public.course_catalog to anon, authenticated;

-- ===========================================================================
-- Learning paths
-- ===========================================================================
create table public.learning_paths (
  id              uuid primary key default gen_random_uuid(),
  slug            text not null unique check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$' and char_length(slug) <= 80),
  title           text not null check (char_length(title) between 3 and 120),
  summary         text not null default '' check (char_length(summary) <= 400),
  description     text not null default '' check (char_length(description) <= 5000),
  skills          text[] not null default '{}',
  projects        text[] not null default '{}',
  careers         text[] not null default '{}',
  duration_label  text check (duration_label is null or char_length(duration_label) <= 60),
  category_id     uuid references public.categories (id) on delete set null,
  sort_order      integer not null default 0,
  is_published    boolean not null default false,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);
create trigger learning_paths_set_updated_at before update on public.learning_paths
  for each row execute function public.set_updated_at();

create table public.learning_path_courses (
  path_id     uuid not null references public.learning_paths (id) on delete cascade,
  course_id   uuid not null references public.courses (id) on delete cascade,
  stage       public.course_level not null default 'beginner',
  sort_order  integer not null default 0,
  primary key (path_id, course_id)
);
create index learning_path_courses_course_idx on public.learning_path_courses (course_id);

alter table public.learning_paths enable row level security;
alter table public.learning_path_courses enable row level security;
revoke all on public.learning_paths, public.learning_path_courses from anon, authenticated;
grant select on public.learning_paths, public.learning_path_courses to anon, authenticated;
grant insert, update, delete on public.learning_paths, public.learning_path_courses to authenticated;

create policy "learning_paths: public read published" on public.learning_paths for select to anon, authenticated
  using (is_published);
create policy "learning_paths: admins all" on public.learning_paths for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "learning_path_courses: public read" on public.learning_path_courses for select to anon, authenticated
  using (exists (select 1 from public.learning_paths lp where lp.id = path_id and lp.is_published));
create policy "learning_path_courses: admins all" on public.learning_path_courses for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

-- ===========================================================================
-- Testimonials (admin-managed; only published ones are public)
-- ===========================================================================
create table public.testimonials (
  id            uuid primary key default gen_random_uuid(),
  name          text not null check (char_length(name) between 2 and 80),
  role          text not null default '' check (char_length(role) <= 120),
  course_title  text not null default '' check (char_length(course_title) <= 160),
  quote         text not null check (char_length(quote) between 10 and 1200),
  rating        smallint check (rating is null or rating between 1 and 5),
  outcome       text not null default '' check (char_length(outcome) <= 200),
  sort_order    integer not null default 0,
  is_published  boolean not null default true,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);
create trigger testimonials_set_updated_at before update on public.testimonials
  for each row execute function public.set_updated_at();
alter table public.testimonials enable row level security;
revoke all on public.testimonials from anon, authenticated;
grant select on public.testimonials to anon, authenticated;
grant insert, update, delete on public.testimonials to authenticated;
create policy "testimonials: public read published" on public.testimonials for select to anon, authenticated
  using (is_published);
create policy "testimonials: admins all" on public.testimonials for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

-- ===========================================================================
-- Wishlist
-- ===========================================================================
create table public.wishlists (
  user_id     uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  course_id   uuid not null references public.courses (id) on delete cascade,
  created_at  timestamptz not null default now(),
  primary key (user_id, course_id)
);
create index wishlists_course_idx on public.wishlists (course_id);
alter table public.wishlists enable row level security;
revoke all on public.wishlists from anon, authenticated;
grant select, insert, delete on public.wishlists to authenticated;
create policy "wishlists: own read" on public.wishlists for select to authenticated
  using (user_id = (select auth.uid()));
create policy "wishlists: own insert" on public.wishlists for insert to authenticated
  with check (user_id = (select auth.uid()));
create policy "wishlists: own delete" on public.wishlists for delete to authenticated
  using (user_id = (select auth.uid()));

-- ===========================================================================
-- Live classes: recordings and attendance
-- ===========================================================================
alter table public.live_classes
  add column if not exists recording_url text check (recording_url is null or (recording_url ~ '^https://' and char_length(recording_url) <= 1000));

-- Instructors (RLS: own course) and admins may share a recording link.
grant update (recording_url) on public.live_classes to authenticated;

create table public.live_class_attendance (
  live_class_id  uuid not null references public.live_classes (id) on delete cascade,
  student_id     uuid not null references public.profiles (id) on delete cascade,
  joined_at      timestamptz not null default now(),
  join_count     integer not null default 1,
  primary key (live_class_id, student_id)
);
create index live_class_attendance_student_idx on public.live_class_attendance (student_id);
alter table public.live_class_attendance enable row level security;
revoke all on public.live_class_attendance from anon, authenticated;
grant select on public.live_class_attendance to authenticated;
create policy "attendance: own read" on public.live_class_attendance for select to authenticated
  using (student_id = (select auth.uid()));
create policy "attendance: instructors read" on public.live_class_attendance for select to authenticated
  using (exists (select 1 from public.live_classes lc where lc.id = live_class_id and public.is_course_instructor(lc.course_id)));
create policy "attendance: admins read" on public.live_class_attendance for select to authenticated
  using ((select public.is_admin()));

-- Records a join and returns the meeting link. Only enrolled students, and
-- only from 15 minutes before the start until the class ends.
create or replace function public.join_live_class(_live_class_id uuid)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  lc public.live_classes;
begin
  if auth.uid() is null then
    raise exception 'Sign in to join' using errcode = '42501';
  end if;
  select * into lc from public.live_classes where id = _live_class_id;
  if lc.id is null or lc.status = 'cancelled' then
    raise exception 'Class not available' using errcode = 'P0002';
  end if;
  if not (public.has_active_enrollment(lc.course_id) or public.is_course_instructor(lc.course_id) or public.is_admin()) then
    raise exception 'Only enrolled students can join this class' using errcode = '42501';
  end if;
  if now() < lc.starts_at - interval '15 minutes' or now() > lc.ends_at then
    raise exception 'This class is not open right now' using errcode = '22023';
  end if;
  if public.has_active_enrollment(lc.course_id) then
    insert into public.live_class_attendance (live_class_id, student_id)
    values (lc.id, auth.uid())
    on conflict (live_class_id, student_id) do update set join_count = public.live_class_attendance.join_count + 1;
  end if;
  return lc.meeting_url;
end;
$$;
revoke execute on function public.join_live_class(uuid) from public, anon;
grant execute on function public.join_live_class(uuid) to authenticated;

-- Upcoming published classes for the public site (no meeting links).
create or replace function public.get_public_upcoming_classes(_limit integer default 4)
returns table (id uuid, title text, course_title text, course_slug text, instructor_name text,
               starts_at timestamptz, ends_at timestamptz, meeting_provider text)
language sql
stable
security definer
set search_path = ''
as $$
  select lc.id, lc.title, c.title, c.slug, p.full_name, lc.starts_at, lc.ends_at, lc.meeting_provider
  from public.live_classes lc
  join public.courses c on c.id = lc.course_id and c.status = 'published' and c.visibility = 'public'
  join public.profiles p on p.id = lc.instructor_id
  where lc.status <> 'cancelled' and lc.ends_at > now()
  order by lc.starts_at
  limit least(greatest(_limit, 1), 12);
$$;
revoke execute on function public.get_public_upcoming_classes(integer) from public;
grant execute on function public.get_public_upcoming_classes(integer) to anon, authenticated;

-- Live platform counts for the home page.
create or replace function public.get_platform_counts()
returns table (courses integer, instructors integer, learners integer, learning_hours integer)
language sql
stable
security definer
set search_path = ''
as $$
  select
    (select count(*)::int from public.courses where status = 'published' and visibility = 'public'),
    (select count(distinct ci.instructor_id)::int from public.course_instructors ci
       join public.courses c on c.id = ci.course_id and c.status = 'published'),
    (select count(distinct student_id)::int from public.enrollments),
    (select coalesce(sum(watched_seconds), 0)::int / 3600 from public.lesson_progress);
$$;
revoke execute on function public.get_platform_counts() from public;
grant execute on function public.get_platform_counts() to anon, authenticated;

-- ===========================================================================
-- Website content settings
-- ===========================================================================
insert into public.site_settings (key, value) values
  ('home_stats', jsonb_build_array(
     jsonb_build_object('label', 'Total learners', 'value', '12,487+'),
     jsonb_build_object('label', 'Available courses', 'value', 'auto:courses'),
     jsonb_build_object('label', 'Expert instructors', 'value', '100+'),
     jsonb_build_object('label', 'Courses completed', 'value', '8,000+'))),
  ('show_partners', 'true'::jsonb),
  ('social', '{}'::jsonb)
on conflict (key) do nothing;

-- New categories from the course catalogue.
insert into public.categories (name, slug, description, sort_order) values
  ('Artificial Intelligence', 'artificial-intelligence', 'AI fundamentals, machine learning basics, generative AI and AI tools.', 90),
  ('Python Programming', 'python-programming', 'Python from fundamentals to automation and real projects.', 91)
on conflict (slug) do nothing;

-- Testimonials published on tekzowacademy.com.
insert into public.testimonials (name, role, quote, sort_order) values
  ('Joshua Marshal', 'English student, Government College', 'We had a graphic designing course instructed by Ms. Sherin. It was very useful and effective in enhancing our skills. Thanks to Tekzow Academy.', 1),
  ('Maheswari Muthuswamy', 'English student', 'Graphic designing and multimedia is very useful — from colour work to AI tools. I learned in the Naan Mudhalvan class, thanks to Sankar sir.', 2),
  ('Adhithya Sankar', 'English student', 'The classes were good and understandable. The trainer had good communication skills and knowledge. The classes helped me make the right choice for my future.', 3),
  ('Rajasudha Sudha', 'Geography student', 'The digital marketing class is very useful for me and very important for my future. I learned a lot of new information across the 18 classes.', 4),
  ('Dhiva Kutty', 'Geography student', 'I''m learning the difference between marketing approaches, the features of digital marketing, and Adobe Express. Trainer: Sangeetha.', 5);

-- Learning paths (no durations: an admin sets those when known).
insert into public.learning_paths (slug, title, summary, skills, projects, careers, category_id, sort_order, is_published)
select v.slug, v.title, v.summary, v.skills, v.projects, v.careers,
       (select id from public.categories where slug = v.cat), v.ord, true
from (values
  ('full-stack-developer', 'Full Stack Developer', 'Build complete web applications, from the interface to the database and deployment.',
   array['HTML5 & CSS3','JavaScript','React.js','Node.js & Express','Python / Django','MySQL & MongoDB','REST APIs','Git & GitHub','Deployment'],
   array['Responsive portfolio website','Full-stack web application with authentication','REST API with a database'],
   array['Frontend Developer','Backend Developer','Full Stack Developer'], 'full-stack-development', 1),
  ('digital-marketing-specialist', 'Digital Marketing Specialist', 'Plan, run and measure campaigns across search, social and email.',
   array['SEO','Social media marketing','Google Ads','Meta Ads','Content marketing','Email marketing','Google Analytics','AI tools for marketing'],
   array['SEO audit of a real website','Paid ad campaign plan','Social media content calendar'],
   array['Digital Marketing Executive','SEO Specialist','Performance Marketer'], 'digital-marketing', 2),
  ('ui-ux-designer', 'UI/UX Designer', 'Research, design and prototype apps and websites people enjoy using.',
   array['User research','Wireframing','User journey mapping','Figma','Prototyping','Design systems','Usability testing'],
   array['Mobile app redesign','Website prototype in Figma','Mini design system'],
   array['UI Designer','UX Designer','Product Designer'], 'ui-ux-design', 3),
  ('cyber-security-professional', 'Cyber Security Professional', 'Understand networks, find vulnerabilities and secure web applications.',
   array['Networking fundamentals','Linux','Python for security','Web application security','OWASP Top 10','Vulnerability assessment','Penetration testing fundamentals'],
   array['Vulnerability assessment report','Ethical hacking lab exercises'],
   array['Security Analyst','SOC Analyst','Penetration Tester'], 'ethical-hacking', 4),
  ('3d-artist', '3D Artist', 'Model, texture, light and render 3D scenes and products in Blender.',
   array['3D fundamentals','Blender','Modelling','Texturing & materials','Lighting','Rendering'],
   array['Product visualisation','Environment scene','3D portfolio'],
   array['3D Artist','3D Modeller','Product Visualiser'], '3d-design', 5),
  ('game-developer', 'Game Developer', 'Design and build playable games with Unity and C#.',
   array['Unity','C#','Game mechanics','Physics','Level design','Game UI','Publishing'],
   array['2D platformer','3D level prototype','Published game build'],
   array['Game Developer','Unity Developer','Level Designer'], 'game-development', 6),
  ('vfx-artist', 'VFX Artist', 'Create motion graphics and visual effects for video and film.',
   array['After Effects','Premiere Pro','Compositing','Motion graphics','Rotoscoping','Tracking','Green screen'],
   array['Motion graphics reel','Green-screen composite','VFX showreel'],
   array['VFX Artist','Motion Graphics Designer','Video Editor'], 'vfx', 7),
  ('ai-python-developer', 'AI & Python Developer', 'Program in Python and apply AI and automation to real problems.',
   array['Python fundamentals','Advanced Python','Data handling','AI fundamentals','Machine learning basics','Generative AI','Automation'],
   array['Automation scripts','Data analysis notebook','AI-powered mini app'],
   array['Python Developer','AI Engineer (junior)','Automation Engineer'], 'artificial-intelligence', 8)
) as v(slug, title, summary, skills, projects, careers, cat, ord)
on conflict (slug) do nothing;
