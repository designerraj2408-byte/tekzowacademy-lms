-- Phase 1 foundation: profiles, roles, categories, role helpers and RLS.
-- Spec refs: sections 5.1 (core tables), 5.2 (constraints), 6 (RLS).

-------------------------------------------------------------------------------
-- Types
-------------------------------------------------------------------------------
create type public.app_role as enum ('student', 'teacher', 'admin', 'super_admin');
create type public.profile_status as enum ('active', 'deactivated');

-------------------------------------------------------------------------------
-- Shared trigger: keep updated_at current
-------------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-------------------------------------------------------------------------------
-- profiles: 1:1 with auth.users
-------------------------------------------------------------------------------
create table public.profiles (
  id           uuid primary key references auth.users (id) on delete cascade,
  full_name    text not null default '' check (char_length(full_name) <= 120),
  phone        text check (phone is null or phone ~ '^\+?[0-9 ()-]{6,20}$'),
  avatar_path  text check (avatar_path is null or char_length(avatar_path) <= 512),
  timezone     text not null default 'Asia/Kolkata' check (char_length(timezone) <= 64),
  status       public.profile_status not null default 'active',
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

comment on table public.profiles is 'Learner/teacher/admin profile; id = auth.users.id.';

create index profiles_status_idx on public.profiles (status);

create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

-------------------------------------------------------------------------------
-- user_roles: a user may hold several roles; only trusted server code writes
-------------------------------------------------------------------------------
create table public.user_roles (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null references public.profiles (id) on delete cascade,
  role         public.app_role not null,
  assigned_by  uuid references public.profiles (id) on delete set null,
  created_at   timestamptz not null default now(),
  constraint user_roles_user_id_role_key unique (user_id, role)
);

comment on table public.user_roles is 'Role grants. No client write access; granted by service role / trusted functions only.';

create index user_roles_role_idx on public.user_roles (role);
create index user_roles_assigned_by_idx on public.user_roles (assigned_by);

-------------------------------------------------------------------------------
-- categories
-------------------------------------------------------------------------------
create table public.categories (
  id           uuid primary key default gen_random_uuid(),
  name         text not null check (char_length(name) between 2 and 80),
  slug         text not null unique check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$' and char_length(slug) <= 80),
  description  text check (description is null or char_length(description) <= 1000),
  image_path   text check (image_path is null or char_length(image_path) <= 512),
  sort_order   integer not null default 0,
  is_active    boolean not null default true,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

create index categories_active_sort_idx on public.categories (is_active, sort_order);

create trigger categories_set_updated_at
  before update on public.categories
  for each row execute function public.set_updated_at();

-------------------------------------------------------------------------------
-- Role helpers (SECURITY DEFINER so RLS policies can call them without
-- recursing into user_roles policies). They only ever answer about the
-- calling user, so they leak nothing about other users.
-------------------------------------------------------------------------------
create or replace function public.has_role(_role public.app_role)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.user_roles ur
    join public.profiles p on p.id = ur.user_id
    where ur.user_id = (select auth.uid())
      and ur.role = _role
      and p.status = 'active'
  );
$$;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.has_role('admin') or public.has_role('super_admin');
$$;

revoke execute on function public.has_role(public.app_role) from public, anon;
revoke execute on function public.is_admin() from public, anon;
grant execute on function public.has_role(public.app_role) to authenticated;
grant execute on function public.is_admin() to authenticated;

-------------------------------------------------------------------------------
-- New auth user -> profile + default 'student' role
-------------------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name)
  values (
    new.id,
    left(coalesce(trim(new.raw_user_meta_data ->> 'full_name'), ''), 120)
  );

  -- Every self-registered account starts as a student. Any other role
  -- must be granted later by an admin through trusted server code.
  insert into public.user_roles (user_id, role)
  values (new.id, 'student');

  return new;
end;
$$;

revoke execute on function public.handle_new_user() from public, anon, authenticated;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-------------------------------------------------------------------------------
-- Privileges: start from nothing, then grant the minimum.
-------------------------------------------------------------------------------
revoke all on public.profiles, public.user_roles, public.categories from anon, authenticated;

grant select on public.profiles to authenticated;
-- Users may edit only these columns of their own row (status/id are admin/server only).
grant update (full_name, phone, avatar_path, timezone) on public.profiles to authenticated;

grant select on public.user_roles to authenticated;

grant select on public.categories to anon, authenticated;
grant insert, update, delete on public.categories to authenticated; -- narrowed by RLS to admins

-------------------------------------------------------------------------------
-- Row Level Security
-------------------------------------------------------------------------------
alter table public.profiles   enable row level security;
alter table public.user_roles enable row level security;
alter table public.categories enable row level security;

-- profiles ---------------------------------------------------------------
create policy "profiles: read own"
  on public.profiles for select to authenticated
  using (id = (select auth.uid()));

create policy "profiles: admins read all"
  on public.profiles for select to authenticated
  using ((select public.is_admin()));

create policy "profiles: update own"
  on public.profiles for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

-- No insert/delete policies: rows are created by the auth trigger and
-- removed only via auth.users deletion.

-- user_roles -------------------------------------------------------------
create policy "user_roles: read own"
  on public.user_roles for select to authenticated
  using (user_id = (select auth.uid()));

create policy "user_roles: admins read all"
  on public.user_roles for select to authenticated
  using ((select public.is_admin()));

-- No insert/update/delete policies and no write grants: users can never
-- self-assign roles. Grants happen through the service role on the server.

-- categories -------------------------------------------------------------
create policy "categories: public read active"
  on public.categories for select to anon, authenticated
  using (is_active);

create policy "categories: admins read all"
  on public.categories for select to authenticated
  using ((select public.is_admin()));

create policy "categories: admins insert"
  on public.categories for insert to authenticated
  with check ((select public.is_admin()));

create policy "categories: admins update"
  on public.categories for update to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

create policy "categories: admins delete"
  on public.categories for delete to authenticated
  using ((select public.is_admin()));
