# Content pipeline: draft → review → publish → rollback

**What this is:** how a lesson unit goes from being written to being in learners' apps, and how we make sure published lessons never vanish, half-appear or change unnoticed.
**Where it lives:** the database part is in `supabase/migrations/20261212000000_content.sql` (tables `content_units`, `content_reviews`, `content_releases`, `content_current`; bucket `content-releases`). The lesson editor is in `apps/admin` (see [Write a lesson](../guides/write-a-lesson.md)). Answer marking, lesson flow and release checking are shared code in `packages/content-schema/src/` (`check.ts`, `flow.ts`, `bundle.ts`). The app's download side is `apps/mobile/src/content/`.
**Who needs it:** the publisher, support ("a lesson is missing") and developers.

## The flow

```mermaid
flowchart LR
  D[Draft] -- Send for review --> R[In review]
  R -- Request changes --> D
  R -- Approve --> A[Approved]
  A -- any edit --> D
  A -- Publish --> P[In a release]
```

1. **Authors** write a unit. Saves are checked against the version you opened, so two people can't overwrite each other's work.
2. **Send for review.** Only drafts can be sent.
3. **The reviewer approves** exactly the version they saw, or **requests changes** with a note. The approval keeps a frozen copy of the unit, its fingerprint (hash), the reviewer's name and qualification, and a "valid until" date 12 months away. **Nobody can approve their own changes.**
4. **Any edit after approval** sends the unit back to draft. The approved copy is untouched, and it's still what learners get until a new version is approved and published.
5. **The publisher** marks approved units as live, then publishes.

## How publishing keeps lessons safe

- **Releases are numbered and frozen.** Publishing builds release _N_ from the latest **approved** copy of every live unit, never from a draft. The database refuses to change or delete a release, even for an administrator.
- **Two steps, one switch.** Step 1 (`prepare_release`) freezes the release. Step 2 uploads it as a file named `releases/N.json`. Step 3 (`activate_release`) checks the file really is in storage, then moves the single "current release" pointer. If any step fails, the pointer doesn't move and the app keeps the previous lessons.
- **Files can be added, never replaced.** Storage rules let publishers add release files but not overwrite or delete them. Each release has a new file name, so no cache can ever serve a stale copy under the same name.
- **Rollback** (`set_current_release`) moves the pointer back to any earlier release. Nothing is rebuilt and nothing is lost: you can roll forward again.
- **Old app versions:** if a release uses a newer content format than an old app understands, that app gets the newest release it _can_ read (`get_release_for_app`), not a crash.
- **Freshness:** `unit_freshness` shows each unit as `ok`, `due_soon` (within 60 days of its approval expiring), `expired` or `never_approved`.
- **Audit:** every create, edit, review, live/unlive, prepare, activate and rollback is written to `audit_log`.

## How the app keeps lessons on the phone

Code: `apps/mobile/src/content/sync.ts` (the rules) and `deps.ts` (the phone and server parts).

1. **On open,** the app shows the lessons already stored on the phone straight away, then quietly asks the server which release is current (`get_release_for_app`).
2. **Same release?** Nothing is downloaded.
3. **Different release** (newer, or older after a rollback)? It downloads `releases/N.json` and only uses it if **all three** checks pass:
   - its fingerprint (SHA-256) matches the one the server recorded when it was published, so a cut-off or damaged download is caught;
   - the release number inside the file is the one expected;
   - every unit passes the content rules.
4. **Any check fails, or the phone is offline?** It keeps the lessons it already has, and reports the problem to Sentry with only the release number and reason (never personal data). Half a release is never shown.
5. **Stored lessons are re-checked every time they're loaded.** A damaged copy is deleted rather than shown.
6. **A lesson in progress is never swapped out.** If a new release arrives mid-lesson, that lesson carries on as it started.
7. **Progress survives typo fixes,** because IDs never change when wording does.

All of this is covered by tests in `apps/mobile/src/content/sync.test.ts`, and checked against a real database with `npm run content:check-download` (see [Test unit on staging](../guides/test-unit-on-staging.md)).

## Checking what's live

- Supabase → Table Editor → `content_current`: the release number the app uses now.
- `content_releases`: every release, its units and lesson IDs, and when it was activated.
- Storage → `content-releases`: the release files.

## Not built yet

Review and publish screens in the editor (phase 3; for now only the test-unit script publishes), the command-line tool (phase 3), and promoting from staging to production (phase 3).
