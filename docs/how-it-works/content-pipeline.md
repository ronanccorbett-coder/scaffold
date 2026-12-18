# Content pipeline: draft → review → publish → rollback

**What this is:** how a lesson unit goes from being written to being in learners' apps, and how we make sure published lessons never vanish, half-appear or change unnoticed.
**Where it lives:** the database part is in `supabase/migrations/20261212000000_content.sql` (tables `content_units`, `content_reviews`, `content_releases`, `content_current`; bucket `content-releases`). The lesson editor is in `apps/admin` (see [Write a lesson](../guides/write-a-lesson.md)). Answer marking and lesson flow are shared with the app in `packages/content-schema/src/check.ts` and `flow.ts`. The app's download side is phase 4.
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

## Checking what's live

- Supabase → Table Editor → `content_current`: the release number the app uses now.
- `content_releases`: every release, its units and lesson IDs, and when it was activated.
- Storage → `content-releases`: the release files.

## Not built yet

Review and publish screens in the editor (phase 3), the command-line tool (phase 3), promoting from staging to production (phase 3), and the app downloading, checking and storing releases on the phone (phase 4).
