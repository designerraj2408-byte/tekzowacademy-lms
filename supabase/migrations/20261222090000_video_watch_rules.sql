-- Video lessons can be completed only after 90% of the video was actually watched.
--
-- * Watch time is accumulated in the database from player heartbeats. Each
--   heartbeat may add at most the wall-clock time since the previous one
--   (x2 for 2x playback, +3s slack), so seeking ahead or sending a forged
--   position never credits unwatched time.
-- * Students can no longer write lesson_progress directly; the two functions
--   below are the only way in, and they re-check entitlement.
-- * Non-video lessons (articles, resources, embeds) complete as before.

alter table public.lesson_progress
  add column watched_seconds        integer not null default 0 check (watched_seconds between 0 and 86400),
  add column max_position_seconds   integer not null default 0 check (max_position_seconds between 0 and 86400),
  add column video_duration_seconds integer check (video_duration_seconds is null or video_duration_seconds between 1 and 86400),
  add column last_heartbeat_at      timestamptz;

-- Direct writes go through the functions from now on.
revoke insert, update on public.lesson_progress from authenticated;

create or replace function public.lesson_watch_required(_watched integer, _duration integer)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select coalesce(_duration, 0) > 0 and _watched >= ceil(_duration * 0.9);
$$;

create or replace function public.is_tracked_video(_lesson_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.lessons
    where id = _lesson_id and lesson_type = 'video' and video_asset_id is not null
  );
$$;
revoke execute on function public.is_tracked_video(uuid) from public, anon;

/** Player heartbeat. Returns the student's watch state for this lesson. */
create or replace function public.record_video_watch(_lesson_id uuid, _position integer, _duration integer)
returns table (watched_seconds integer, duration_seconds integer, max_position_seconds integer, can_complete boolean, completed boolean)
language plpgsql
security definer
set search_path = ''
as $$
#variable_conflict use_column
declare
  uid uuid := auth.uid();
  lp public.lesson_progress;
  l public.lessons;
  pos integer := least(greatest(coalesce(_position, 0), 0), 86400);
  dur integer;
  elapsed numeric;
  credit integer := 0;
begin
  if uid is null then
    raise exception 'Please log in again' using errcode = '42501';
  end if;
  select * into l from public.lessons where id = _lesson_id;
  if l.id is null or not public.can_access_lesson(_lesson_id)
     or not public.has_active_enrollment(public.section_course_id(l.section_id)) then
    raise exception 'You are not enrolled in this course' using errcode = '42501';
  end if;
  -- Teacher-entered duration wins; otherwise the player's (bounded) value.
  dur := coalesce(nullif(l.duration_seconds, 0), least(greatest(coalesce(_duration, 0), 0), 86400));
  if dur = 0 then dur := null; end if;
  if dur is not null then pos := least(pos, dur); end if;

  select * into lp from public.lesson_progress where student_id = uid and lesson_id = _lesson_id for update;

  if lp.id is null then
    insert into public.lesson_progress (student_id, lesson_id, status, last_position_seconds, max_position_seconds,
                                        video_duration_seconds, last_heartbeat_at)
    values (uid, _lesson_id, 'in_progress', pos, 0, dur, now())
    returning * into lp;
  else
    elapsed := extract(epoch from (now() - coalesce(lp.last_heartbeat_at, now())));
    if pos > lp.last_position_seconds then
      credit := least(pos - lp.last_position_seconds, floor(elapsed * 2 + 3)::integer);
    end if;
    update public.lesson_progress
       set last_position_seconds  = pos,
           watched_seconds        = least(coalesce(dur, 86400), watched_seconds + greatest(credit, 0)),
           max_position_seconds   = greatest(max_position_seconds, least(pos, lp.last_position_seconds + greatest(credit, 0))),
           video_duration_seconds = coalesce(dur, video_duration_seconds),
           last_heartbeat_at      = now()
     where id = lp.id
    returning * into lp;
  end if;

  return query select lp.watched_seconds, lp.video_duration_seconds, lp.max_position_seconds,
                      public.lesson_watch_required(lp.watched_seconds, lp.video_duration_seconds),
                      lp.status = 'completed';
end;
$$;
revoke execute on function public.record_video_watch(uuid, integer, integer) from public, anon;
grant execute on function public.record_video_watch(uuid, integer, integer) to authenticated;

/** Mark/unmark a lesson complete. Video lessons need 90% watched first. */
create or replace function public.set_lesson_completed(_lesson_id uuid, _completed boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  l public.lessons;
  lp public.lesson_progress;
begin
  if uid is null then
    raise exception 'Please log in again' using errcode = '42501';
  end if;
  select * into l from public.lessons where id = _lesson_id;
  if l.id is null or not public.can_access_lesson(_lesson_id)
     or not public.has_active_enrollment(public.section_course_id(l.section_id)) then
    raise exception 'You are not enrolled in this course' using errcode = '42501';
  end if;
  select * into lp from public.lesson_progress where student_id = uid and lesson_id = _lesson_id for update;

  if _completed and public.is_tracked_video(_lesson_id)
     and (lp.id is null or not public.lesson_watch_required(lp.watched_seconds, lp.video_duration_seconds)) then
    raise exception 'Watch at least 90%% of the video to complete this lesson' using errcode = 'P0001';
  end if;

  if lp.id is null then
    insert into public.lesson_progress (student_id, lesson_id, status, completed_at)
    values (uid, _lesson_id, case when _completed then 'completed'::public.progress_status else 'in_progress' end,
            case when _completed then now() end);
  else
    update public.lesson_progress
       set status = case when _completed then 'completed'::public.progress_status else 'in_progress' end,
           completed_at = case when _completed then coalesce(completed_at, now()) end
     where id = lp.id;
  end if;
end;
$$;
revoke execute on function public.set_lesson_completed(uuid, boolean) from public, anon;
grant execute on function public.set_lesson_completed(uuid, boolean) to authenticated;
