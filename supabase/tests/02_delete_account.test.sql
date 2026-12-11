-- Proves Delete account removes only the caller, with all their data.
-- Run with: npm run db:test
begin;
create extension if not exists pgtap with schema extensions;
select plan(8);

insert into auth.users (id, email) values
  ('11111111-1111-1111-1111-111111111111', 'a@test.local'),
  ('22222222-2222-2222-2222-222222222222', 'b@test.local');
insert into public.xp_events (user_id, amount, reason) values
  ('11111111-1111-1111-1111-111111111111', 10, 'lesson_complete'),
  ('22222222-2222-2222-2222-222222222222', 10, 'lesson_complete');

-- Signed out: can't call it.
set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
select throws_ok($$ select public.delete_my_account() $$, '42501', null, 'signed-out users cannot call delete_my_account');
reset role;

-- User A deletes their account.
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}', true);
select lives_ok($$ select public.delete_my_account() $$, 'user A can delete their own account');
reset role;

select is((select count(*)::int from auth.users where id = '11111111-1111-1111-1111-111111111111'), 0, 'user A''s login is gone');
select is((select count(*)::int from public.profiles where id = '11111111-1111-1111-1111-111111111111'), 0, 'user A''s profile is gone');
select is((select count(*)::int from public.streaks where user_id = '11111111-1111-1111-1111-111111111111'), 0, 'user A''s streak is gone');
select is((select count(*)::int from public.xp_events where user_id = '11111111-1111-1111-1111-111111111111'), 0, 'user A''s XP is gone');
select is((select count(*)::int from public.xp_events where user_id = '22222222-2222-2222-2222-222222222222'), 1, 'user B''s data is untouched');
select is((select count(*)::int from auth.users where id = '22222222-2222-2222-2222-222222222222'), 1, 'user B''s login is untouched');

select * from finish();
rollback;
