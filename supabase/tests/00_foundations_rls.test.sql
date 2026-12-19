-- Proves the phase 1 security rules (prompt §10: "Write SQL tests proving this").
-- Run with: npm run db:test
begin;
create extension if not exists pgtap with schema extensions;
select plan(24);

-- Two ordinary users and one publisher.
insert into auth.users (id, email) values
  ('11111111-1111-1111-1111-111111111111', 'a@test.local'),
  ('22222222-2222-2222-2222-222222222222', 'b@test.local'),
  ('33333333-3333-3333-3333-333333333333', 'pub@test.local');
insert into public.admin_roles (user_id, role) values
  ('33333333-3333-3333-3333-333333333333', 'publisher');

-- RLS is on for every public table.
select is(
  (select count(*)::int from pg_tables where schemaname = 'public' and not rowsecurity),
  0,
  'every public table has row level security enabled'
);

select is(
  (select count(*)::int from public.profiles),
  3,
  'a profile is created automatically for each new user'
);

-- ── Acting as user A ───────────────────────────────────────
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}', true);

select is((select count(*)::int from public.profiles), 1, 'user A sees only one profile');
select is(
  (select id from public.profiles),
  '11111111-1111-1111-1111-111111111111'::uuid,
  'and it is their own'
);

select lives_ok(
  $$ update public.profiles set first_name = 'Sam', timezone = 'Pacific/Chatham' $$,
  'user A can update their own name and timezone'
);

update public.profiles set first_name = 'Hacked' where id = '22222222-2222-2222-2222-222222222222';
reset role;
select is(
  (select first_name from public.profiles where id = '22222222-2222-2222-2222-222222222222'),
  null,
  'user A cannot change user B''s profile'
);
set local role authenticated;

select throws_ok(
  $$ update public.profiles set created_at = now() - interval '1 year' $$,
  '42501',
  null,
  'users cannot edit protected columns'
);

select throws_ok(
  $$ update public.profiles set timezone = 'Mars/Olympus_Mons' $$,
  '23514',
  null,
  'invalid timezones are rejected'
);

select throws_ok(
  $$ update public.profiles set reminder_mode = 'fixed', reminder_time = null $$,
  '23514',
  null,
  'fixed reminders need a time'
);

select throws_ok(
  $$ insert into public.profiles (id) values ('44444444-4444-4444-4444-444444444444') $$,
  '42501',
  null,
  'users cannot insert profiles directly'
);

select throws_ok(
  $$ delete from public.profiles $$,
  '42501',
  null,
  'users cannot delete profiles directly'
);

select ok((select count(*) from public.app_config) >= 6, 'users can read remote config');

select is(
  (select value from public.app_config where key = 'paywall_enabled'),
  'false'::jsonb,
  'paywall is off by default'
);

update public.app_config set value = 'true' where key = 'paywall_enabled';
select is(
  (select value from public.app_config where key = 'paywall_enabled'),
  'false'::jsonb,
  'ordinary users cannot change config'
);

select throws_ok(
  $$ insert into public.audit_log (action, target) values ('x', 'y') $$,
  '42501',
  null,
  'users cannot write to the audit log'
);

select is((select count(*)::int from public.audit_log), 0, 'ordinary users cannot read the audit log');
select is((select count(*)::int from public.admin_roles), 0, 'ordinary users hold no admin roles');

select throws_ok(
  $$ insert into public.admin_roles (user_id, role) values ('11111111-1111-1111-1111-111111111111', 'publisher') $$,
  '42501',
  null,
  'users cannot grant themselves admin roles'
);

-- ── Acting as a guest with no session (anon) ──────────────
reset role;
set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);

select ok((select count(*) from public.app_config) >= 6, 'logged-out app can read remote config');
select throws_ok($$ select * from public.profiles $$, '42501', null, 'anon cannot read profiles');

-- ── Acting as the publisher ───────────────────────────────
reset role;
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"33333333-3333-3333-3333-333333333333","role":"authenticated"}', true);
update public.app_config set value = 'true' where key = 'paywall_enabled';
select is(
  (select value from public.app_config where key = 'paywall_enabled'),
  'false'::jsonb,
  'without two-step login (aal2), even a publisher cannot change config'
);

select set_config('request.jwt.claims', '{"sub":"33333333-3333-3333-3333-333333333333","role":"authenticated","aal":"aal2"}', true);

update public.app_config set value = 'true' where key = 'sponsor_slot_enabled';
select is(
  (select count(*)::int from public.audit_log where target = 'app_config:sponsor_slot_enabled'),
  1,
  'a publisher can change config, and the change is audited'
);

reset role;
select throws_ok(
  $$ delete from public.audit_log $$,
  'P0001',
  'audit_log is append-only',
  'nobody can delete audit history'
);

select ok(
  has_table_privilege('service_role', 'public.admin_roles', 'INSERT')
    and has_table_privilege('service_role', 'public.admin_profiles', 'UPDATE'),
  'server tools (service role) can set up admins (granted explicitly; newer projects do not auto-grant)'
);

select * from finish();
rollback;
