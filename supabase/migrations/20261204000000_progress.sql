-- Progress: XP and streaks (prompt §10, plan §4–5).
-- Pulled forward from phase 5 by the owner (docs/decisions.md, 2026-12-04), so the
-- Learn screen shows real numbers from the server instead of made-up ones.
--
-- What is NOT here yet: `complete_lesson` (needs the lessons table, phase 3–4),
-- earning and using freezes, and `replay_streak`. Until then nothing writes to
-- these tables, so every user truly has 0 XP and a 0-day streak.
--
-- Rule: the server is the source of truth. Clients can READ their own rows and
-- can never insert, update or delete them. Only server functions write here.

-- ─────────────────────────────────────────────────────────────
-- Streaks: one row per user, counted in the user's local calendar days.
-- ─────────────────────────────────────────────────────────────

create table public.streaks (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  current integer not null default 0 check (current >= 0),
  longest integer not null default 0 check (longest >= current),
  -- The last local date (user's timezone) on which the streak was extended.
  last_active_local_date date,
  -- Freezes cover a missed day automatically. Hold at most 2 (prompt §6).
  freezes_held smallint not null default 0 check (freezes_held between 0 and 2),
  updated_at timestamptz not null default now()
);

comment on table public.streaks is 'Each user''s streak. Written only by server functions (complete_lesson, phase 5).';

create trigger streaks_touch before update on public.streaks
  for each row execute function public.touch_updated_at();

-- Every profile gets a streak row, so the app never has to handle "no row".
create function public.handle_new_profile()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.streaks (user_id) values (new.id) on conflict (user_id) do nothing;
  return new;
end;
$$;

create trigger on_profile_created after insert on public.profiles
  for each row execute function public.handle_new_profile();

-- Profiles that already exist (made before this migration).
insert into public.streaks (user_id)
  select id from public.profiles
  on conflict (user_id) do nothing;

alter table public.streaks enable row level security;

create policy "Users read their own streak" on public.streaks
  for select to authenticated using (user_id = (select auth.uid()));

revoke all on public.streaks from anon, authenticated;
grant select on public.streaks to authenticated;

-- ─────────────────────────────────────────────────────────────
-- XP events: an append-only log. A user's XP is the sum of their rows,
-- so the XP rules can change later without rewriting history (plan §4).
-- ─────────────────────────────────────────────────────────────

create table public.xp_events (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles (id) on delete cascade,
  amount integer not null check (amount > 0),
  -- 10 XP per completed lesson, +5 for 100% accuracy (prompt §6).
  reason text not null check (reason in ('lesson_complete', 'perfect_lesson')),
  created_at timestamptz not null default now()
);

comment on table public.xp_events is 'Append-only XP log. Written only by server functions (complete_lesson, phase 5).';

create index xp_events_user_id_idx on public.xp_events (user_id);

alter table public.xp_events enable row level security;

create policy "Users read their own XP events" on public.xp_events
  for select to authenticated using (user_id = (select auth.uid()));

revoke all on public.xp_events from anon, authenticated;
grant select on public.xp_events to authenticated;

-- ─────────────────────────────────────────────────────────────
-- The streak a user sees today.
-- The stored `current` only changes when a lesson is completed, so on its own it
-- would keep showing yesterday's streak after a missed day. This works out what is
-- true TODAY, in the user's timezone:
--   - active today or yesterday            → the streak still stands
--   - missed days, but enough freezes held → still stands (the freezes get used
--                                            when the next lesson is completed)
--   - missed more days than freezes held   → 0
-- Kept as a pure function so the edge cases can be tested with fixed dates.
-- ─────────────────────────────────────────────────────────────

create function public.effective_streak(
  stored_current integer,
  last_active date,
  freezes integer,
  today date
)
returns integer
language sql
immutable
set search_path = ''
as $$
  select case
    when last_active is null or stored_current = 0 then 0
    when last_active >= today - 1 then stored_current
    -- Days missed = the gap between last active and today, not counting either end.
    when (today - last_active - 1) <= freezes then stored_current
    else 0
  end;
$$;

-- Everything the Learn screen needs, in one call.
-- security invoker: runs as the caller, so row level security still applies and
-- a user can only ever get their own numbers.
create function public.get_my_progress()
returns table (
  xp_total integer,
  current_streak integer,
  longest_streak integer,
  freezes_held integer,
  done_today boolean,
  today_local_date date
)
language sql
stable
security invoker
set search_path = ''
as $$
  select
    coalesce((select sum(x.amount) from public.xp_events x where x.user_id = p.id), 0)::integer,
    public.effective_streak(s.current, s.last_active_local_date, s.freezes_held, t.today),
    s.longest,
    s.freezes_held::integer,
    coalesce(s.last_active_local_date = t.today, false),
    t.today
  from public.profiles p
  join public.streaks s on s.user_id = p.id
  cross join lateral (select (now() at time zone p.timezone)::date as today) t
  where p.id = (select auth.uid());
$$;

revoke execute on function public.handle_new_profile() from public, anon, authenticated;
revoke execute on function public.get_my_progress() from public, anon;
grant execute on function public.get_my_progress() to authenticated;
