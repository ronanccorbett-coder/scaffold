# How it works: overview

**What this is:** the whole Scaffold system on one page: the parts, what each one does, and how they talk to each other.
**Where it lives:** across the phone app, the admin website, and several online services (listed below).
**Who needs it:** anyone new to Scaffold, and anyone working out where a problem is coming from.

## The parts

| Part            | What it does                                                                                                               | Where you see it                                  |
| --------------- | -------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------- |
| **Phone app**   | What learners use: lessons, streaks, XP. Built with Expo (a toolkit for making iPhone and Android apps from one codebase). | On the phone. Code in `apps/mobile`.              |
| **Admin panel** | A private website where content is written, reviewed and published. _(Phase 3; a holding page for now.)_                   | A web address on Vercel. Code in `apps/admin`.    |
| **Supabase**    | The backend: user accounts, the database, file storage and server functions.                                               | supabase.com → your project. Code in `supabase/`. |
| **Sentry**      | Records app crashes and errors so we can fix them.                                                                         | sentry.io                                         |
| **PostHog**     | Counts what people do (lessons started, finished), never who they are.                                                     | posthog.com                                       |
| **RevenueCat**  | Handles in-app purchases through Apple and Google. _(Phase 6.)_                                                            | revenuecat.com                                    |
| **EAS**         | Expo's cloud service that builds the app and sends it to the App Store and Google Play.                                    | expo.dev                                          |
| **GitHub**      | Stores the code, runs the automatic checks (CI) and nightly backups.                                                       | github.com                                        |

```mermaid
flowchart LR
  Phone[Phone app] -- sign in, save progress --> Supabase
  Phone -- downloads published lessons --> Supabase
  Admin[Admin panel] -- write, review, publish --> Supabase
  Phone -- crashes --> Sentry
  Phone -- anonymous events --> PostHog
  Phone -- purchases --> RevenueCat
  RevenueCat -- "who's premium" --> Supabase
  GitHub -- builds via --> EAS
  EAS -- uploads --> Stores[App Store / Google Play]
  GitHub -- nightly backup --> GitHub
```

## Three environments

- **local:** a private copy of Supabase running on the developer's Mac (needs Docker). Safe to break.
- **staging:** a real online copy for testing. The CLI's `content:push` and admin publishing default to staging.
- **production:** what real users use.

Each one has its own Supabase project and its own keys. The app learns which environment it's in from `EXPO_PUBLIC_APP_ENV`.

## Settings and secrets

- **Public settings** (safe to ship inside the app) start with `EXPO_PUBLIC_` (app) or `NEXT_PUBLIC_` (admin). The full list is in `apps/mobile/.env.example` and `apps/admin/.env.example`.
- **Secrets** (service-role keys, API keys) never go in the app or in git. They live in:
  - **EAS:** expo.dev → project → Environment variables
  - **Vercel:** Project → Settings → Environment Variables
  - **Supabase Edge Function secrets:** Project → Edge Functions → Secrets (for example `RESEND_API_KEY` for email codes, from phase 2)
  - **GitHub Actions secrets:** repo → Settings → Secrets and variables → Actions (`STAGING_DB_URL`, `PRODUCTION_DB_URL`, `BACKUP_PASSPHRASE` for backups)

## CI (automatic checks)

Every pull request on GitHub runs:

1. **Typecheck:** catches code that uses data the wrong way.
2. **Lint and format:** code style rules.
3. **Tests:** including the colour-contrast test, which fails if any text becomes hard to read.
4. **Database:** builds the database from scratch using every migration, then runs the security tests (RLS).

If any step fails, the change shouldn't be merged.

## Database security (RLS)

Every table has **Row Level Security** turned on. The database itself checks who is asking, and each learner can only see and change their own rows. Some tables (like the audit log) can only be written by server functions. Tests in `supabase/tests/` prove this, and CI runs them on every change.
