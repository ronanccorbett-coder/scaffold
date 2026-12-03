# Analytics and error tracking

**What this is:** what the app measures with PostHog, what it reports to Sentry, and what it never collects.
**Where it lives:** code in `apps/mobile/src/lib/analytics.ts` and `monitoring.ts`. Data at posthog.com and sentry.io.
**Who needs it:** the owner (reading dashboards) and developers (adding events).

## Privacy rules

- **Never** send names, emails or phone numbers to PostHog or Sentry. The code removes any property called `email`, `name`, `first_name`, `phone`, `token` or `password`, and masks anything that looks like an email address in text.
- Users are counted by an anonymous ID only.
- If the keys aren't set (`EXPO_PUBLIC_POSTHOG_KEY`, `EXPO_PUBLIC_SENTRY_DSN`), nothing is sent at all.

## Event list

Add new events here first, then to the `AnalyticsEvent` list in `analytics.ts`.

| Event                           | When                            | Properties                              | Built in  |
| ------------------------------- | ------------------------------- | --------------------------------------- | --------- |
| `app_open`                      | The app finishes starting       | `app_env`                               | Phase 1 ✔ |
| `lesson_start`                  | A lesson opens                  | lesson_id, release_version              | Phase 4   |
| `exercise_answer`               | Check is tapped                 | exercise_id, type, correct, duration_ms | Phase 4   |
| `lesson_complete`               | Lesson finished                 | lesson_id, accuracy, xp, is_replay      | Phase 4   |
| `lesson_quit`                   | User leaves a lesson early      | lesson_id, exercise_index               | Phase 4   |
| `streak_extended`               | Streak goes up                  | streak                                  | Phase 5   |
| `streak_freeze_used`            | A freeze saved the streak       | streak                                  | Phase 5   |
| `streak_lost`                   | Streak reset to 0               | previous_streak                         | Phase 5   |
| `signup_prompt_shown`           | "Save your progress" shown      |                                         | Phase 2   |
| `signup_completed`              | Guest becomes an account        | method (apple/google/email)             | Phase 2   |
| `reminder_opened`               | App opened from a reminder      | category                                | Phase 5   |
| `paywall_viewed`                | Paywall shown                   |                                         | Phase 6   |
| `chest_earned`                  | Chest awarded                   | tier, milestone_type                    | Phase 5b  |
| `chest_opened`                  | Chest opened                    | tier, bolts                             | Phase 5b  |
| `shop_viewed`                   | Shop opened                     |                                         | Phase 5b  |
| `item_purchased`                | Item bought                     | item_id, price                          | Phase 5b  |
| `freeze_purchased`              | Freeze bought                   |                                         | Phase 5b  |
| `streak_repaired`               | Repair bought                   |                                         | Phase 5b  |
| `purchase_blocked_insufficient` | Buy tapped without enough Bolts | item_id, shortfall                      | Phase 5b  |

The PostHog dashboard (retention, completion rate, sign-up conversion, average streak, most-failed exercises) is set up once these events exist (phases 4–5).

## Crash reporting (Sentry)

- Crashes and errors are sent with the environment name (local, staging or production).
- Only the anonymous user ID is kept. Names and emails are stripped before sending.
- Source maps (which turn crash reports back into readable code locations) are uploaded automatically during EAS builds once `SENTRY_AUTH_TOKEN` is set in EAS.
