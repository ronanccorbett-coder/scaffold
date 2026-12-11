-- Proves the progress rules: users only see their own XP and streak, can never
-- write them, and the "streak shown today" maths handles missed days and freezes.
-- Run with: npm run db:test
begin;
create extension if not exists pgtap with schema extensions;
select plan(24);

insert into auth.users (id, email) values
  ('11111111-1111-1111-1111-111111111111', 'a@test.local'),
  ('22222222-2222-2222-2222-222222222222', 'b@test.local');

select is(
  (select count(*)::int from public.streaks),
  2,
  'a streak row is created automatically for each new user'
);
select is(
  (select current from public.streaks where user_id = '11111111-1111-1111-1111-111111111111'),
  0,
  'new streaks start at 0'
);

-- Server-side writes (as the database owner, like complete_lesson will be).
insert into public.xp_events (user_id, amount, reason) values
  ('11111111-1111-1111-1111-111111111111', 10, 'lesson_complete'),
  ('11111111-1111-1111-1111-111111111111', 5, 'perfect_lesson'),
  ('22222222-2222-2222-2222-222222222222', 10, 'lesson_complete');
update public.streaks
  set current = 4, longest = 9, freezes_held = 1,
      last_active_local_date = (now() at time zone 'Pacific/Auckland')::date
  where user_id = '11111111-1111-1111-1111-111111111111';

-- ── Acting as user A ───────────────────────────────────────
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}', true);

select is((select count(*)::int from public.streaks), 1, 'user A sees only their own streak');
select is((select count(*)::int from public.xp_events), 2, 'user A sees only their own XP events');

select throws_ok(
  $$ insert into public.xp_events (user_id, amount, reason)
     values ('11111111-1111-1111-1111-111111111111', 1000, 'lesson_complete') $$,
  '42501', null, 'user A cannot give themselves XP'
);
select throws_ok(
  $$ update public.streaks set current = 365 $$,
  '42501', null, 'user A cannot change their streak'
);
select throws_ok(
  $$ delete from public.xp_events $$,
  '42501', null, 'user A cannot delete XP events'
);
select throws_ok(
  $$ insert into public.streaks (user_id) values ('11111111-1111-1111-1111-111111111111') $$,
  '42501', null, 'user A cannot create streak rows'
);

select is((select xp_total from public.get_my_progress()), 15, 'get_my_progress sums only user A''s XP');
select is((select current_streak from public.get_my_progress()), 4, 'streak active today is shown');
select is((select longest_streak from public.get_my_progress()), 9, 'longest streak is returned');
select is((select freezes_held from public.get_my_progress()), 1, 'freezes held are returned');
select is((select done_today from public.get_my_progress()), true, 'done_today is true after activity today');
select is((select count(*)::int from public.get_my_progress()), 1, 'get_my_progress returns exactly one row');

-- ── Acting as user B ───────────────────────────────────────
select set_config('request.jwt.claims', '{"sub":"22222222-2222-2222-2222-222222222222","role":"authenticated"}', true);
select is((select xp_total from public.get_my_progress()), 10, 'user B gets only their own XP');
select is((select current_streak from public.get_my_progress()), 0, 'user B with no activity has a 0 streak');

-- ── Signed out (anon) ──────────────────────────────────────
reset role;
set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
select throws_ok($$ select * from public.streaks $$, '42501', null, 'signed-out users cannot read streaks');
select throws_ok($$ select * from public.xp_events $$, '42501', null, 'signed-out users cannot read XP');
select throws_ok($$ select * from public.get_my_progress() $$, '42501', null, 'signed-out users cannot call get_my_progress');
reset role;

-- ── effective_streak: the streak shown today ───────────────
select is(public.effective_streak(5, date '2026-12-04', 0, date '2026-12-04'), 5, 'active today: streak stands');
select is(public.effective_streak(5, date '2026-12-03', 0, date '2026-12-04'), 5, 'active yesterday: streak stands until tonight');
select is(public.effective_streak(5, date '2026-12-02', 0, date '2026-12-04'), 0, 'one missed day, no freeze: streak is lost');
select is(public.effective_streak(5, date '2026-12-01', 2, date '2026-12-04'), 5, 'two missed days, two freezes: streak stands');
select is(public.effective_streak(5, date '2026-11-30', 2, date '2026-12-04'), 0, 'three missed days, two freezes: streak is lost');

select * from finish();
rollback;
