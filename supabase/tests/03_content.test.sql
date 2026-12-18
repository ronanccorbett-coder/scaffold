-- Proves the content system: who can do what, the review workflow, and that
-- publishing, rollback and old-app compatibility can't leave the app with
-- missing, half-published or changed lessons.
-- Run with: npm run db:test
begin;
create extension if not exists pgtap with schema extensions;
select plan(60);

-- ── People ─────────────────────────────────────────────────
-- author, reviewer, publisher, someone who is author+reviewer, and a learner.
insert into auth.users (id, email) values
  ('a0000000-0000-0000-0000-000000000001', 'author@test.local'),
  ('a0000000-0000-0000-0000-000000000002', 'reviewer@test.local'),
  ('a0000000-0000-0000-0000-000000000003', 'publisher@test.local'),
  ('a0000000-0000-0000-0000-000000000004', 'both@test.local'),
  ('a0000000-0000-0000-0000-000000000005', 'learner@test.local');
insert into public.admin_roles (user_id, role) values
  ('a0000000-0000-0000-0000-000000000001', 'author'),
  ('a0000000-0000-0000-0000-000000000002', 'reviewer'),
  ('a0000000-0000-0000-0000-000000000003', 'publisher'),
  ('a0000000-0000-0000-0000-000000000004', 'author'),
  ('a0000000-0000-0000-0000-000000000004', 'reviewer');
insert into public.admin_profiles (user_id, display_name, qualification) values
  ('a0000000-0000-0000-0000-000000000002', 'Rev Iewer', 'Chartered Accountant (CA ANZ)'),
  ('a0000000-0000-0000-0000-000000000004', 'Bo Th', 'Chartered Accountant (CA ANZ)');

-- A minimal unit document with a given title.
create function pg_temp.unit(title text) returns jsonb language sql as $$
  select jsonb_build_object(
    'schemaVersion', 1, 'id', 'gst-basics-ab12', 'course', 'money', 'title', title,
    'factsAsOf', '2026-12-01',
    'lessons', jsonb_build_array(jsonb_build_object(
      'id', 'what-gst-is-cd34', 'title', 'What GST is',
      'exercises', jsonb_build_array(jsonb_build_object(
        'id', 'card-ef56', 'type', 'info_card', 'body', 'GST is a tax.')))));
$$;
-- Somewhere to remember values between steps (release numbers aren't predictable).
create temp table t (k text primary key, v text);
grant all on t to authenticated, anon;

create function pg_temp.act_as(uid text) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated', 'aal', 'aal2')::text, true);
$$;
create function pg_temp.hash() returns text language sql as $$
  select content_hash from public.content_units where id = 'gst-basics-ab12';
$$;

-- ── Who can do what ────────────────────────────────────────
set local role authenticated;

select pg_temp.act_as('a0000000-0000-0000-0000-000000000005'); -- learner
select throws_ok($$ select public.save_unit(pg_temp.unit('X')) $$, '42501', null, 'a learner cannot save units');
select throws_ok($$ select * from public.prepare_release() $$, '42501', null, 'a learner cannot publish');

select set_config('request.jwt.claims', '{"sub":"a0000000-0000-0000-0000-000000000001","role":"authenticated","aal":"aal1"}', true);
select throws_ok($$ select public.save_unit(pg_temp.unit('X')) $$, '42501', null,
  'an author who has not entered their authenticator code (aal1) cannot save');
select is((select array_agg(r::text) from public.my_admin_roles() r), array['author'],
  'but the admin site can still see their role, to ask for the code');

select pg_temp.act_as('a0000000-0000-0000-0000-000000000001'); -- author
select throws_ok(
  $$ insert into public.content_units (id, course, title, document, content_hash)
     values ('gst-basics-ab12', 'money', 'X', pg_temp.unit('X'), 'x') $$,
  '42501', null, 'nobody writes unit rows directly, only through the functions'
);

-- ── Author writes and sends for review ─────────────────────
select lives_ok($$ select public.save_unit(pg_temp.unit('GST basics')) $$, 'an author can create a unit');
select is((select status::text from public.content_units), 'draft', 'new units start as drafts');
select throws_ok($$ select public.save_unit(pg_temp.unit('Overwrite')) $$, '40001', null,
  'saving without the current hash never overwrites someone else''s work');
select throws_ok($$ select public.save_unit(pg_temp.unit('Overwrite'), 'stale') $$, '40001', null,
  'saving with an out-of-date hash is refused');
select lives_ok($$ select public.save_unit(pg_temp.unit('GST basics'), pg_temp.hash()) $$,
  'saving with the current hash works');
select throws_ok($$ select public.submit_unit_for_review('gst-basics-ab12', 'stale') $$, '40001', null,
  'sending an out-of-date version for review is refused');
select lives_ok($$ select public.submit_unit_for_review('gst-basics-ab12', pg_temp.hash()) $$,
  'an author can send a draft for review');
select is((select status::text from public.content_units), 'in_review', 'it is now in review');
select throws_ok($$ select public.review_unit('gst-basics-ab12', pg_temp.hash(), 'approved') $$, '42501', null,
  'an author cannot approve');

-- ── Reviewer ───────────────────────────────────────────────
select pg_temp.act_as('a0000000-0000-0000-0000-000000000002');
select throws_ok($$ select public.review_unit('gst-basics-ab12', 'stale', 'approved') $$, '40001', null,
  'a reviewer must approve the exact version they saw');
select throws_ok($$ select public.review_unit('gst-basics-ab12', pg_temp.hash(), 'changes_requested') $$, '22023', null,
  'requesting changes needs a note saying what to change');
select lives_ok($$ select public.review_unit('gst-basics-ab12', pg_temp.hash(), 'approved', 'Checked rates.') $$,
  'a reviewer can approve');
select is((select status::text from public.content_units), 'approved', 'the unit is approved');
select results_eq(
  $$ select reviewer_name, reviewer_role, valid_until, content_hash = pg_temp.hash(), approved_document ->> 'title'
     from public.content_reviews $$,
  $$ values ('Rev Iewer', 'Chartered Accountant (CA ANZ)', (current_date + interval '12 months')::date, true, 'GST basics') $$,
  'the approval records who, their qualification, 12 months validity, the hash and a frozen copy'
);

-- ── Any edit after approval goes back to draft ─────────────
select pg_temp.act_as('a0000000-0000-0000-0000-000000000001');
select lives_ok($$ select public.save_unit(pg_temp.unit('GST basics (edited, unreviewed)'), pg_temp.hash()) $$,
  'an author can edit an approved unit');
select is((select status::text from public.content_units), 'draft', 'editing an approved unit sends it back to draft');

-- ── Second pair of eyes ────────────────────────────────────
select pg_temp.act_as('a0000000-0000-0000-0000-000000000004'); -- author + reviewer
select lives_ok($$ select public.save_unit(pg_temp.unit('GST basics (edited by Bo)'), pg_temp.hash()) $$, 'Bo edits');
select lives_ok($$ select public.submit_unit_for_review('gst-basics-ab12', pg_temp.hash()) $$, 'Bo submits');
select throws_ok($$ select public.review_unit('gst-basics-ab12', pg_temp.hash(), 'approved') $$, '42501', null,
  'nobody can approve their own changes');

-- ── Publisher ──────────────────────────────────────────────
select pg_temp.act_as('a0000000-0000-0000-0000-000000000001');
select throws_ok($$ select public.set_unit_live('gst-basics-ab12', true) $$, '42501', null, 'an author cannot publish');

select pg_temp.act_as('a0000000-0000-0000-0000-000000000003'); -- publisher
select lives_ok($$ select public.set_unit_live('gst-basics-ab12', true) $$, 'a publisher can mark an approved unit live');

insert into t select 'v1', version::text from public.prepare_release('First publish');
select is(
  (select bundle #>> '{units,0,title}' from public.content_releases where version = (select v::int from t where k = 'v1')),
  'GST basics',
  'a release ships the APPROVED copy, never the unreviewed draft that came after it'
);
select is(
  (select lesson_ids from public.content_releases where version = (select v::int from t where k = 'v1')),
  array['what-gst-is-cd34'],
  'the release lists its lesson IDs (for checking completions)'
);
select is(
  (select (bundle ->> 'release')::int from public.content_releases where version = (select v::int from t where k = 'v1')),
  (select v::int from t where k = 'v1'),
  'the bundle carries its own release number'
);

-- The app can't see a release until its file is confirmed.
reset role;
set local role anon;
select is((select count(*)::int from public.get_release_for_app()), 0, 'before activation the app sees no release');
reset role;
set local role authenticated;
select pg_temp.act_as('a0000000-0000-0000-0000-000000000003');

select throws_ok(
  format($$ select public.activate_release(%s, 'releases/missing.json', repeat('a', 64)) $$, (select v from t where k = 'v1')),
  'P0002', null, 'a release whose file is not in storage cannot go live'
);
select is((select count(*)::int from public.content_current), 0, 'and the pointer did not move');

-- Upload the file (as the publisher, through storage's own rules).
select lives_ok(
  $$ insert into storage.objects (bucket_id, name) values ('content-releases', 'releases/' || (select v from t where k = 'v1') || '.json') $$,
  'a publisher can add a release file'
);
select lives_ok(
  format($$ select public.activate_release(%1$s, 'releases/%1$s.json', repeat('a', 64)) $$, (select v from t where k = 'v1')),
  'once the file exists, activation works'
);
select throws_ok(
  format($$ select public.activate_release(%1$s, 'releases/%1$s.json', repeat('a', 64)) $$, (select v from t where k = 'v1')),
  '22023', null, 'a release can only be activated once'
);

reset role;
set local role anon;
select results_eq(
  $$ select version, storage_path, file_sha256 from public.get_release_for_app() $$,
  format($$ values (%1$s, 'releases/%1$s.json'::text, repeat('a', 64)) $$, (select v from t where k = 'v1')),
  'signed-out apps can ask for the current release, and get its file and fingerprint'
);
select throws_ok($$ select * from public.content_units $$, '42501', null, 'signed-out users cannot read unit drafts');
select throws_ok($$ select * from public.content_releases $$, '42501', null, 'signed-out users cannot read the release table');

-- ── Releases and their files are frozen ────────────────────
reset role; -- even the database owner can't change them
select throws_ok(
  format($$ update public.content_releases set bundle = '{}' where version = %s $$, (select v from t where k = 'v1')),
  '42501', null, 'a release''s content can never be changed'
);
select throws_ok(
  format($$ update public.content_releases set storage_path = 'elsewhere' where version = %s $$, (select v from t where k = 'v1')),
  '42501', null, 'an activated release''s file details can never be changed'
);
select throws_ok(
  format($$ delete from public.content_releases where version = %s $$, (select v from t where k = 'v1')),
  '42501', null, 'releases are never deleted'
);

set local role authenticated;
select pg_temp.act_as('a0000000-0000-0000-0000-000000000003');
update storage.objects set name = 'releases/replaced.json' where bucket_id = 'content-releases';
reset role;
select is(
  (select count(*)::int from storage.objects where bucket_id = 'content-releases'
     and name = 'releases/' || (select v from t where k = 'v1') || '.json'),
  1, 'published release files cannot be renamed or overwritten'
);
select is(
  (select count(*)::int from pg_policies
   where schemaname = 'storage' and tablename = 'objects' and cmd in ('UPDATE', 'DELETE', 'ALL')
     and (coalesce(qual, '') || coalesce(with_check, '')) like '%content-releases%'),
  0, 'no storage rule lets anyone update or delete release files (the Storage API checks these)'
);
set local role authenticated;
select pg_temp.act_as('a0000000-0000-0000-0000-000000000005');
select throws_ok(
  $$ insert into storage.objects (bucket_id, name) values ('content-releases', 'releases/evil.json') $$,
  '42501', null, 'a learner cannot add release files'
);

-- ── A second release, then rollback ────────────────────────
select pg_temp.act_as('a0000000-0000-0000-0000-000000000002'); -- reviewer approves Bo's edit
select lives_ok($$ select public.review_unit('gst-basics-ab12', pg_temp.hash(), 'approved') $$, 'Bo''s edit is approved by someone else');
select pg_temp.act_as('a0000000-0000-0000-0000-000000000003');
insert into t select 'v2', version::text from public.prepare_release('Second');
insert into storage.objects (bucket_id, name) values ('content-releases', 'releases/' || (select v from t where k = 'v2') || '.json');
select public.activate_release((select v::int from t where k = 'v2'), 'releases/' || (select v from t where k = 'v2') || '.json', repeat('b', 64));
select is((select version from public.get_release_for_app()), (select v::int from t where k = 'v2'), 'the app now gets release 2');
select is(
  (select bundle #>> '{units,0,title}' from public.content_releases where version = (select v::int from t where k = 'v2')),
  'GST basics (edited by Bo)', 'release 2 has the newly approved copy'
);

select lives_ok(format($$ select public.set_current_release(%s) $$, (select v from t where k = 'v1')), 'a publisher can roll back');
select is((select version from public.get_release_for_app()), (select v::int from t where k = 'v1'), 'after rollback the app gets release 1 again');
select is(
  (select bundle #>> '{units,0,title}' from public.content_releases where version = (select v::int from t where k = 'v2')),
  'GST basics (edited by Bo)', 'rolling back loses nothing: release 2 is still intact to roll forward to'
);

insert into t select 'v3', version::text from public.prepare_release('Never activated');
select throws_ok(format($$ select public.set_current_release(%s) $$, (select v from t where k = 'v3')), '22023', null,
  'you can only roll to a release that was activated');

-- ── Unpublishing a unit ────────────────────────────────────
select lives_ok($$ select public.set_unit_live('gst-basics-ab12', false) $$, 'a publisher can take a unit out');
insert into t select 'v4', version::text from public.prepare_release('Without GST');
select is(
  (select jsonb_array_length(bundle -> 'units') from public.content_releases where version = (select v::int from t where k = 'v4')),
  0, 'the next release leaves the unit out'
);

-- ── Old app versions keep working ──────────────────────────
reset role;
-- Pretend release 2 used a newer content format (schema 2) and is current.
alter table public.content_releases disable trigger content_releases_frozen;
update public.content_releases set schema_version = 2 where version = (select v::int from t where k = 'v2');
alter table public.content_releases enable trigger content_releases_frozen;
update public.content_current set version = (select v::int from t where k = 'v2');
select is((select version from public.get_release_for_app(1)), (select v::int from t where k = 'v1'),
  'an older app that only reads format 1 gets the newest release it can read');
select is((select version from public.get_release_for_app(2)), (select v::int from t where k = 'v2'),
  'a newer app gets the current release');

-- ── Freshness ──────────────────────────────────────────────
set local role authenticated;
select pg_temp.act_as('a0000000-0000-0000-0000-000000000001');
select is((select freshness from public.unit_freshness), 'ok', 'a recent approval is ok');
reset role;
update public.content_reviews set valid_until = current_date + 30;
select is((select freshness from public.unit_freshness), 'due_soon', 'within 60 days of expiry is due soon');
update public.content_reviews set valid_until = current_date - 1;
select is((select freshness from public.unit_freshness), 'expired', 'past the date is expired');
set local role authenticated;
select pg_temp.act_as('a0000000-0000-0000-0000-000000000005');
select is((select count(*)::int from public.unit_freshness), 0, 'learners cannot see content admin views');
reset role;

-- ── Audit trail ────────────────────────────────────────────
select ok(
  (select array_agg(distinct action) from public.audit_log) @> array[
    'unit.create', 'unit.update', 'unit.submit_for_review', 'unit.review', 'unit.set_live',
    'unit.unset_live', 'release.prepare', 'release.activate', 'release.set_current'],
  'every step is written to the audit log'
);

select * from finish();
rollback;
