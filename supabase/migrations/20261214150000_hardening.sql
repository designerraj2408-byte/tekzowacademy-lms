-- Phase 8: hardening.
-- Spec refs: 13 (rate limits on auth and public endpoints), 6 (RLS everywhere).
--
-- rate_limits: fixed-window counters shared by every server instance.
-- Keys are SHA-256 hashes built on the server (no raw IPs or emails stored).
-- Only the service role (trusted server code) can touch this table/function.

create table public.rate_limits (
  key           text primary key check (char_length(key) between 8 and 200),
  window_start  timestamptz not null default now(),
  hits          integer not null default 1 check (hits >= 0)
);

comment on table public.rate_limits is 'Server-side rate limit counters (hashed keys). Service role only.';

create index rate_limits_window_idx on public.rate_limits (window_start);

alter table public.rate_limits enable row level security;
revoke all on public.rate_limits from anon, authenticated;
-- No policies: API roles can never read or write it.

create or replace function public.rate_limit_hit(_key text, _limit integer, _window_seconds integer)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  current_hits integer;
begin
  if _limit < 1 or _window_seconds < 1 or _window_seconds > 86400 then
    raise exception 'Invalid rate limit' using errcode = '22023';
  end if;

  insert into public.rate_limits as rl (key, window_start, hits)
  values (_key, now(), 1)
  on conflict (key) do update set
    window_start = case when rl.window_start <= now() - make_interval(secs => _window_seconds) then now() else rl.window_start end,
    hits         = case when rl.window_start <= now() - make_interval(secs => _window_seconds) then 1 else rl.hits + 1 end
  returning hits into current_hits;

  -- Occasional clean-up of stale windows keeps the table small.
  if random() < 0.01 then
    delete from public.rate_limits where window_start < now() - interval '1 day';
  end if;

  return current_hits <= _limit;
end;
$$;

revoke execute on function public.rate_limit_hit(text, integer, integer) from public, anon, authenticated;
grant execute on function public.rate_limit_hit(text, integer, integer) to service_role;
grant select, insert, update, delete on public.rate_limits to service_role;
