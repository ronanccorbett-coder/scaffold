-- Phase 1: foundations.
-- Creates the tables every later phase builds on: user profiles, remote config,
-- admin roles and the audit log. Content, progress, shop and subscription tables
-- arrive in their own phases' migrations (see docs/decisions.md).
--
-- Rule: Row Level Security is ON for every table. Clients only ever see their
-- own rows; anything else goes through checked functions.

-- ─────────────────────────────────────────────────────────────
-- Helpers
-- ─────────────────────────────────────────────────────────────

-- True if the text is a real IANA timezone name, e.g. 'Pacific/Auckland'.
create function public.is_valid_timezone(tz text)
returns boolean
language sql
stable
set search_path = ''
as $$
  select exists (select 1 from pg_catalog.pg_timezone_names where name = tz);
$$;

create function public.touch_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- ─────────────────────────────────────────────────────────────
-- Profiles: one row per signed-in or guest user.
-- Minimum data only (prompt §11): optional first name, the over-18 flag,
-- timezone and reminder settings. No birth date, phone or location.
-- ─────────────────────────────────────────────────────────────

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  first_name text check (first_name is null or char_length(first_name) between 1 and 50),
  -- null until the user answers "Are you 18 or over?". Treated as NOT adult until true.
  is_adult boolean,
  timezone text not null default 'Pacific/Auckland',
  -- 'surprise' = random time 8–10pm each day (addendum E), 'fixed' = reminder_time, 'off'.
  reminder_mode text not null default 'surprise' check (reminder_mode in ('surprise', 'fixed', 'off')),
  reminder_time time,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint profiles_timezone_valid check (public.is_valid_timezone(timezone)),
  constraint profiles_fixed_time_set check (reminder_mode <> 'fixed' or reminder_time is not null)
);

comment on table public.profiles is 'One row per user (guest or signed in). Created automatically on sign-up.';
comment on column public.profiles.is_adult is 'Answer to "Are you 18 or over?". Ads and sponsored content only ever show when this is true.';

create trigger profiles_touch before update on public.profiles
  for each row execute function public.touch_updated_at();

-- Create the profile automatically whenever an auth user (including a guest) is created.
create function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id) values (new.id) on conflict (id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

alter table public.profiles enable row level security;

create policy "Users read their own profile" on public.profiles
  for select to authenticated using (id = (select auth.uid()));

create policy "Users update their own profile" on public.profiles
  for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

-- Clients may only change these columns; id and timestamps are never client-editable.
revoke all on public.profiles from anon, authenticated;
grant select on public.profiles to authenticated;
grant update (first_name, is_adult, timezone, reminder_mode, reminder_time)
  on public.profiles to authenticated;

-- ─────────────────────────────────────────────────────────────
-- Admin roles (author, reviewer, publisher) and reviewer details.
-- Managed by the owner in the Supabase dashboard (docs/guides/add-a-reviewer.md).
-- ─────────────────────────────────────────────────────────────

create type public.admin_role as enum ('author', 'reviewer', 'publisher');

create table public.admin_roles (
  user_id uuid not null references auth.users (id) on delete cascade,
  role public.admin_role not null,
  granted_at timestamptz not null default now(),
  primary key (user_id, role)
);

comment on table public.admin_roles is 'Who can use the admin panel, and as what. Add rows here to give someone access.';

-- True if the current user holds the given role (or any role when null).
create function public.has_admin_role(wanted public.admin_role default null)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.admin_roles r
    where r.user_id = (select auth.uid())
      and (wanted is null or r.role = wanted)
  );
$$;

alter table public.admin_roles enable row level security;

create policy "Admins read their own roles" on public.admin_roles
  for select to authenticated using (user_id = (select auth.uid()));

revoke all on public.admin_roles from anon, authenticated;
grant select on public.admin_roles to authenticated;

create table public.admin_profiles (
  user_id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null check (char_length(display_name) between 1 and 100),
  -- e.g. 'Chartered Accountant (CA ANZ)' (addendum Q2). Auto-fills review records.
  qualification text check (qualification is null or char_length(qualification) <= 100),
  updated_at timestamptz not null default now()
);

comment on table public.admin_profiles is 'Name and qualification shown on content review records.';

create trigger admin_profiles_touch before update on public.admin_profiles
  for each row execute function public.touch_updated_at();

alter table public.admin_profiles enable row level security;

create policy "Admins read admin profiles" on public.admin_profiles
  for select to authenticated using (public.has_admin_role());

create policy "Admins update their own admin profile" on public.admin_profiles
  for update to authenticated
  using (user_id = (select auth.uid()) and public.has_admin_role())
  with check (user_id = (select auth.uid()));

revoke all on public.admin_profiles from anon, authenticated;
grant select on public.admin_profiles to authenticated;
grant update (display_name, qualification) on public.admin_profiles to authenticated;

-- ─────────────────────────────────────────────────────────────
-- Remote config: feature flags and tunable values, read-only to the app.
-- Changed by publishers (docs/guides/turn-the-paywall-or-sponsor-slot-on-or-off.md).
-- ─────────────────────────────────────────────────────────────

create table public.app_config (
  key text primary key check (key ~ '^[a-z][a-z0-9_]*$'),
  value jsonb not null,
  description text not null,
  updated_at timestamptz not null default now()
);

comment on table public.app_config is 'Remote settings the app reads on launch. Change values here, not in code.';

create trigger app_config_touch before update on public.app_config
  for each row execute function public.touch_updated_at();

alter table public.app_config enable row level security;

create policy "Everyone reads config" on public.app_config
  for select to anon, authenticated using (true);

create policy "Publishers change config values" on public.app_config
  for update to authenticated
  using (public.has_admin_role('publisher'))
  with check (public.has_admin_role('publisher'));

revoke all on public.app_config from anon, authenticated;
grant select on public.app_config to anon, authenticated;
grant update (value) on public.app_config to authenticated;

-- Defaults: everything off (prompt §8). shop_enabled is turned on for local in seed.sql
-- and for staging by hand (docs/guides/turn-the-shop-on-or-off.md).
insert into public.app_config (key, value, description) values
  ('paywall_enabled', 'false', 'Show the Upgrade entry point and paywall screen.'),
  ('sponsor_slot_enabled', 'false', 'Show the sponsor card on the lesson-complete screen (adults, non-premium only).'),
  ('shop_enabled', 'false', 'Show the Shop and Your Ute tabs. Chests and Bolts work either way.'),
  ('premium_benefits', '[]', 'List of premium benefit lines shown on the paywall.'),
  ('min_supported_app_version', '"0.0.0"', 'Older app versions see a "please update" screen.'),
  ('reminder_copy', $json${
  "general": [
    { "id": "g01", "title": "Oi, {name}.", "title_no_name": "Oi.", "body": "Your lesson's been waiting longer than a tradie quote." },
    { "id": "g02", "title": "3 minutes. That's it.", "body": "Shorter than the ad break. Go on." },
    { "id": "g03", "title": "Yeah nah… yeah?", "body": "Yeah. Quick lesson, then back to the couch." },
    { "id": "g04", "title": "Tea sorted? Lesson time.", "body": "3 minutes. Less time than doing the dishes." },
    { "id": "g05", "title": "\"This won't take long\"", "body": "Famous last words on site. This time it's true — 3 minutes." },
    { "id": "g06", "title": "The tax man never sleeps", "body": "You should though. One quick lesson first." },
    { "id": "g07", "title": "Measure twice, learn once", "body": "Tonight's lesson is ready when you are." },
    { "id": "g08", "title": "No ladder required", "body": "Just your thumb and 3 minutes." },
    { "id": "g09", "title": "Knocked off for the day?", "body": "Your money skills haven't. Quick lesson?" },
    { "id": "g10", "title": "GST won't learn itself", "body": "Well, it might. But you won't. 3 minutes." },
    { "id": "g11", "title": "Your future self called", "body": "They said cheers in advance. Quick lesson?" },
    { "id": "g12", "title": "Scaffolds go up one level at a time", "body": "So do money skills. Tonight's level is ready." },
    { "id": "g13", "title": "Hard yakka, tiny dose", "body": "One lesson and you're done for the night." },
    { "id": "g14", "title": "Phone's already in your hand", "body": "Might as well make it count. 3 minutes." }
  ],
  "streak_active": [
    { "id": "s01", "title": "Your {streak}-day streak called", "body": "It's feeling a bit neglected. Give it a hand?" },
    { "id": "s02", "title": "Don't leave your streak out in the rain", "body": "It's not treated timber. Quick lesson?" },
    { "id": "s03", "title": "{streak} days of solid framing", "body": "Add another stud tonight." },
    { "id": "s04", "title": "Your streak isn't load-bearing yet", "body": "One more lesson and it's a day stronger." },
    { "id": "s05", "title": "Streak inspection tonight", "body": "Currently passing. Keep it that way — 3 minutes." },
    { "id": "s06", "title": "Invoice due: 1 lesson", "body": "Pay before midnight to keep your {streak}-day streak." },
    { "id": "s07", "title": "She'll be right?", "body": "Only if you do a lesson. {streak} days on the line." }
  ],
  "comeback": [
    { "id": "c01", "title": "Streak's gone. You're not.", "body": "Day one's the hardest. Start a new one tonight." },
    { "id": "c02", "title": "Every job starts with one nail", "body": "Start a fresh streak in 3 minutes." },
    { "id": "c03", "title": "We kept your spot warm", "body": "Your next lesson's right where you left it." }
  ],
  "freeze_saved": [
    { "id": "f01", "title": "Your streak freeze pulled a shift", "body": "Don't make it work overtime. Lesson tonight?" },
    { "id": "f02", "title": "Close call", "body": "A freeze saved your {streak}-day streak. Back on the tools?" }
  ]
}$json$::jsonb, 'Reminder notification lines by category (addendum E). Owner-approved defaults.');

-- ─────────────────────────────────────────────────────────────
-- Audit log: who changed what, append-only (prompt §14).
-- Written only by server functions; readable by admins.
-- ─────────────────────────────────────────────────────────────

create table public.audit_log (
  id bigint generated always as identity primary key,
  actor uuid references auth.users (id) on delete set null,
  action text not null,
  target text not null,
  before_hash text,
  after_hash text,
  details jsonb,
  created_at timestamptz not null default now()
);

comment on table public.audit_log is 'Every content change, review, publish, rollback and config change. Never edited or deleted.';

create index audit_log_created_at_idx on public.audit_log (created_at desc);

alter table public.audit_log enable row level security;

create policy "Admins read the audit log" on public.audit_log
  for select to authenticated using (public.has_admin_role());

revoke all on public.audit_log from anon, authenticated;
grant select on public.audit_log to authenticated;

-- Record every config change automatically.
create function public.audit_app_config()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.audit_log (actor, action, target, before_hash, after_hash, details)
  values (
    (select auth.uid()),
    'config.update',
    'app_config:' || new.key,
    md5(old.value::text),
    md5(new.value::text),
    jsonb_build_object('before', old.value, 'after', new.value)
  );
  return new;
end;
$$;

create trigger app_config_audit after update on public.app_config
  for each row when (old.value is distinct from new.value)
  execute function public.audit_app_config();

-- Nobody, not even the service role via the API, should rewrite history.
-- One exception: when an admin's account is deleted, their user id is blanked
-- (on delete set null) so the entry stays but no longer points at a person.
create function public.audit_log_guard()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'UPDATE'
     and old.actor is not null and new.actor is null
     and (to_jsonb(new) - 'actor') = (to_jsonb(old) - 'actor') then
    return new;
  end if;
  raise exception 'audit_log is append-only';
end;
$$;

create trigger audit_log_append_only before update or delete on public.audit_log
  for each row execute function public.audit_log_guard();

-- Lock down helper functions: callable only where needed.
revoke execute on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.audit_app_config() from public, anon, authenticated;
revoke execute on function public.audit_log_guard() from public, anon, authenticated;
