# XP, streaks and freezes

**What this is:** how a user's XP and daily streak are stored and worked out.
**Where it lives:** the **Learn** tab in the app (XP top right, streak in the big card). In Supabase: Table Editor → `streaks` and `xp_events`. Code: `supabase/migrations/20261204000000_progress.sql`, `apps/mobile/src/api/progress.ts`.
**Who needs it:** support ("my streak is wrong") and developers.

## What works today

- Every account gets a `streaks` row automatically, starting at 0.
- The Learn tab shows the user's real XP total and streak, straight from the server.
- Tapping the streak opens **Your streak**: current, longest, freezes held, and how streaks work.

**Not built yet:** nothing can _earn_ XP or extend a streak yet, because there are no lessons. That arrives with `complete_lesson` once the content system (phase 3) and lesson player (phase 4) exist. Until then every user truly has 0 XP and a 0-day streak. Earning and using streak freezes also arrives then.

## The rules (prompt §6)

- **XP:** 10 per completed lesson, plus 5 for 100% accuracy. Each award is a row in `xp_events`. A user's XP is the sum of their rows. Rows are never changed, so the rules can change later without rewriting history.
- **Streak:** grows at most once a day, counted in the user's own timezone (`profiles.timezone`, kept in step with the phone).
- **Freezes:** hold up to 2. A freeze covers one missed day.

## What the user sees today

The `streaks` row only changes when a lesson is finished. So the server works out the streak that's true **today** (`effective_streak`):

| Last lesson was…                       | Streak shown |
| -------------------------------------- | ------------ |
| today or yesterday                     | the streak   |
| 2+ days ago, and freezes cover the gap | the streak   |
| 2+ days ago, more gap than freezes     | 0            |

Example: a 5-day streak, last lesson Monday, nothing Tuesday or Wednesday. On Thursday it shows 5 if they hold 2 freezes, and 0 if they hold fewer.

## Who can change what

- Users can **read** only their own `streaks` and `xp_events` rows.
- Nobody can write to them from the app. Only server functions will. The SQL tests in `supabase/tests/01_progress.test.sql` prove this.

## Checking a user's streak

Supabase → Table Editor → `streaks` → filter `user_id` by the user's ID (Authentication → Users → search their email → copy the ID).
