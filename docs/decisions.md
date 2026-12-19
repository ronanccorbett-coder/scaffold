# Decision log

**What this is:** every decision about Scaffold that isn't obvious from the code, with the reason and the option we didn't pick.
**Where it lives:** `docs/decisions.md`, also shown in the admin panel at `/docs`.
**Who needs it:** anyone wondering "why is it built like this?" before changing it.

Newest entries go at the bottom of each section. Each entry covers **what** was decided, **why**, and the alternative that was **rejected**.

---

## Owner decisions (addendum section A, 2026-12-02)

| #   | Decision                                                                                                                                                                                                                              | Why                                                            | Rejected                                        |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------- | ----------------------------------------------- |
| Q1  | No existing brand. Three options (A Hi-Vis Orange, B Site Yellow, C Workwear Navy) are previewed in the dev-only `/dev/brand` screen. The owner picks one and the others are deleted before phase 2.                                  | Easier to choose by seeing them on a real phone.               | Picking a brand without seeing it.              |
| Q2  | The reviewer is a Chartered Accountant. Qualification string: `Chartered Accountant (CA ANZ)`, auto-filled from `admin_profiles`.                                                                                                     | Professional review is required before publishing (prompt §7). | Free-text qualification on every review.        |
| Q3  | Reminders default to a random time between 8 and 10pm, different each day ("Surprise me"). Users can set a fixed time or turn them off.                                                                                               | The owner's call. Evening suits tradies after knock-off.       | The prompt's 12:00 smoko default.               |
| Q4  | The database is the working source of truth. YAML comes in through `content:push` (as drafts only) and goes out by export or `content:pull`. A push is refused if the unit was edited in admin since the last pull (checked by hash). | Stops edits silently overwriting each other.                   | YAML as the source of truth; two-way auto-sync. |
| Q5  | Claude Code builds locally and pushes to GitHub. GitHub Actions runs CI and backups.                                                                                                                                                  | The owner's setup.                                             | n/a                                             |
| Q6  | Admin on Vercel Hobby (free) now, Vercel Pro (US$20/mo) before public launch.                                                                                                                                                         | Free while building; Pro is needed for commercial use.         | Paying from day one.                            |
| Q7  | The owner has an iPhone. No paid accounts yet.                                                                                                                                                                                        | n/a                                                            | n/a                                             |
| Q8  | Offline lessons sync if they're up to **96 hours** old. Future timestamps are rejected, with 5 minutes of clock slack.                                                                                                                | Site workers can be out of signal over a long weekend.         | 48 hours.                                       |
| Q9  | Every unit needs a `factsAsOf` date. Every review expires 12 months after approval. Expired units stay live but are flagged.                                                                                                          | Tax rates change; old facts must be re-checked.                | No expiry; pulling expired units from the app.  |
| Q10 | Replaying a finished lesson earns 0 XP. It still counts for the streak and records attempts, but not for lesson-count chest milestones.                                                                                               | Stops XP farming while still rewarding practice.               | Full XP for replays.                            |
| Q11 | App name is "Scaffold" for now. Store name availability is checked in phase 7.                                                                                                                                                        | Not needed until the store record exists.                      | n/a                                             |

---

## Phase 1: foundations

### The owner develops on a Mac, not Windows (2026-12-02)

- **What:** The README and docs target macOS (Apple Silicon, zsh). npm scripts stay cross-platform (no bash-only syntax), so Windows would still work.
- **Why:** The owner confirmed the Mac is their main machine. This overrides prompt §0.5 and addendum Q5.
- **Bonus:** A Mac can run the iOS Simulator and local iOS builds once Xcode is installed. Plan flag 12 (iOS end-to-end tests need a Mac) no longer applies.
- **Rejected:** Keeping Windows/PowerShell as the documented path.

### Expo SDK 58, React Native 0.88, React 19.3, TypeScript 6 (2026-12-02)

- **What:** The latest stable versions when the project started. The admin panel uses Next.js 16.4 on the same React version.
- **Why:** The prompt asks for the latest SDK. Using one React version for both apps avoids duplicate-React bugs in the monorepo.
- **Rejected:** Older SDKs.

### ESLint 9 with typescript-eslint and React hooks rules, not Expo's preset (2026-12-02)

- **What:** One `eslint.config.mjs` at the root covering both apps.
- **Why:** `eslint-config-expo` crashed in this monorepo: its import plugin's TypeScript resolver failed, and its React plugin doesn't support ESLint 10. ESLint 9 with typescript-eslint is simpler and stable.
- **Rejected:** Expo's preset; ESLint 10.

### Each phase adds its own database migration (2026-12-02)

- **What:** Phase 1 creates `profiles`, `admin_roles`, `admin_profiles`, `app_config` and `audit_log`. Content tables arrive in phase 3, progress tables in phase 5, shop tables in phase 5b, subscriptions in phase 6.
- **Why:** Each table ships with the code and tests that use it. No half-designed tables sit around unused.
- **Rejected:** Creating every table from prompt §10 up front.

### Profiles are created automatically, and `is_adult` starts empty (2026-12-02)

- **What:** A database trigger creates a profile whenever any user is created, guests included. `is_adult` stays empty (null) until the user answers, and empty is treated as "not an adult".
- **Why:** The app never has to remember to create a profile. Ads and sponsors stay off until someone actually says they're 18+.
- **Rejected:** Creating profiles from the app; defaulting `is_adult` to false (that would lose the difference between "said no" and "hasn't answered").

### `reminder_mode` replaces `reminder_enabled` (2026-12-02)

- **What:** `profiles.reminder_mode` is one of `surprise` (the default), `fixed` or `off`. `reminder_time` is only used for `fixed`.
- **Why:** Addendum E has three reminder modes, not on/off.
- **Rejected:** An on/off flag plus a separate mode column.

### Audit entries outlive deleted admin accounts (2026-12-02)

- **What:** `audit_log` can't be edited or deleted. The one exception: when an admin's account is deleted, their user id in old entries is blanked.
- **Why:** Account deletion must remove personal data (prompt §11), but the record that a change happened must stay.
- **Rejected:** Blocking deletion of admin accounts; deleting their audit history.

### Backups are encrypted GitHub Actions artifacts kept for 30 days (2026-12-02)

- **What:** A nightly job dumps staging and production, encrypts the dump with a passphrase (AES-256), and stores it as a private workflow artifact. If its secrets aren't set yet, it skips with a warning instead of failing.
- **Why:** Free, encrypted, and needs no extra storage account. It's a stopgap until Supabase Pro adds managed backups.
- **Rejected:** An S3 or Google Drive bucket, which is another account and might cost money.

### Admin-panel Sentry moves to phase 3 (2026-12-02)

- **What:** The mobile app has Sentry from phase 1. The admin panel gets it in phase 3, when it has real code.
- **Why:** A holding page has nothing to monitor.
- **Rejected:** Wiring Sentry into an empty page.

### Sentry and PostHog switch off when their keys aren't set (2026-12-02)

- **What:** Without `EXPO_PUBLIC_SENTRY_DSN` or `EXPO_PUBLIC_POSTHOG_KEY`, the app runs normally and sends nothing. Errors go to the developer console instead.
- **Why:** Local development works without accounts.
- **Rejected:** Crashing at startup when keys are missing.

### Provisional app ID `nz.scaffold.app` (2026-12-02)

- **What:** The iOS bundle ID and Android package are set to `nz.scaffold.app`.
- **Why:** The first EAS build needs one.
- **Must confirm:** this ID can't be changed once the app is in the stores. Confirm it, or replace it with one based on a domain the owner owns, before the first store upload.
- **Rejected:** n/a (open question).

### Default Expo app icon and splash image are still in place (2026-12-02)

- **What:** The app icon and splash image are still Expo's defaults. The splash background is already set to dark charcoal.
- **Why:** The real icon has to come from the human illustrator or designer (addendum D.2 bans generated art).
- **Must fix:** before any store build. Addendum D.2 treats a default icon in a build as a bug.

---

## Phase 2: sign-up and log-in

### Build against a hosted staging project, not local Docker (2026-12-03)

- **What:** The app is developed against the `scaffold-staging` Supabase project. Local Docker stays for running the database tests.
- **Why:** The phone can reach it from anywhere, Google sign-in redirects just work, and Docker isn't needed to try the app. Staging is a free project we needed anyway.
- **Rejected:** Local Docker only. The phone must share the Mac's Wi-Fi, and OAuth redirects are fiddly.

### Brand: Hi-Vis Orange (2026-12-04)

- **What:** The owner picked option A, **Hi-Vis Orange** (orange `#FF7A1A` buttons with charcoal text, the Rubik font). Options B (Site Yellow) and C (Workwear Navy), their fonts (Nunito, Lexend) and the `/dev/brand` preview screen are deleted. `src/design/tokens.ts` now holds one brand.
- **Why:** The owner chose it after seeing all three on the iPhone. "For now": a human designer may refine it before launch.
- **Rejected:** Keeping all three options in the code. That's dead code and extra fonts in the app download.

### The Supabase project `jiaqvlxkwwkobxjmtifn` is staging (2026-12-04)

- **What:** The first hosted project (created as "scaffold", which Supabase labels "production" by default) is our **staging** project. The app's `apps/mobile/.env` points at it. A separate production project will be made closer to launch.
- **Why:** It was brand new and empty, and staging was what we needed first.
- **Rejected:** Keeping it for production and making a second project now. That's an extra project to manage before we need it.
- **Watch out:** The Supabase CLI asks for confirmation before changing it, because of the "production" label. Rename it to `scaffold-staging` in Project Settings → General to avoid confusion.

### Google sign-in uses the browser pop-up for now (2026-12-03)

- **What:** "Continue with Google" opens a secure in-app browser (`expo-web-browser`) at Google's page via Supabase, then swaps the returned code for a session (PKCE).
- **Why:** It works in Expo Go today, before the Apple Developer account and a development build exist.
- **Rejected for now:** Google's native account sheet (`@react-native-google-signin/google-signin`). It's smoother but needs a development build. Revisit before launch.

### Sessions are stored in the keychain in pieces (2026-12-03)

- **What:** The Supabase session is saved with `expo-secure-store`, split into pieces of 1,800 characters or fewer (`src/lib/chunkedSecureStore.ts`).
- **Why:** The prompt asks for tokens in secure storage, and the keychain only takes about 2 KB per item.
- **Rejected:** AsyncStorage (not encrypted); an encryption key in the keychain plus encrypted data in AsyncStorage (more moving parts).

### Signing in with Google for the first time creates the account (2026-12-03)

- **What:** Log in and sign up are the same button. New accounts then answer the two questions (first name, 18+) before reaching the app.
- **Why:** One obvious action, and no "do I have an account?" moment.
- **Rejected:** Separate sign-up and log-in screens.

### Known warning: Sentry and expo-router (2026-12-03)

- **What:** Metro prints "expo-router contains an invalid package.json configuration … router-store". It comes from Sentry's optional Expo Router integration looking for a file that moved in expo-router 58. Metro falls back and everything works.
- **Action:** Clears when Sentry updates. Harmless until then.

---

## Owner changes to the phase order (2026-12-04)

### App shell, XP and streak pulled forward from phases 5 and 5b

- **What:** Before finishing phase 2, the owner asked for the rest of the app to be built out: the Learn / Shop / Me tabs (addendum F.9), the Learn layout, and real XP and streak numbers. The `streaks` and `xp_events` tables, their security rules and `get_my_progress` were built now. Not built: `complete_lesson`, earning or using freezes, and the shop itself. They need lessons (phases 3–4) and chests (phase 5b).
- **Why:** The owner wants to see where everything will live. They chose real (zero) numbers over sample numbers, which the project rules forbid.
- **Rejected:** "Coming soon" cards with no backend (the owner preferred real data), and a dev-only mock with sample numbers (throwaway work).

### Sign in with Apple deferred: Google only for now

- **What:** The owner said to stick with Google sign-in for now. Guest mode, Apple and email codes are still in the plan.
- **Watch out:** Apple requires Sign in with Apple in any app that offers Google sign-in (App Store guideline 4.8). It **must** be added before the first App Store build. TestFlight and Expo Go testing are unaffected.

### The streak shown is worked out for today, on the server

- **What:** `effective_streak` in the progress migration decides the streak shown today from the stored streak, the last active day and the freezes held. A streak with more missed days than freezes shows 0 straight away, before the next lesson resets it.
- **Why:** Otherwise someone who stopped a week ago would still see their old streak. The server stays the source of truth, and the app does no maths.
- **Rejected:** A nightly job that resets lapsed streaks (more moving parts and timezone-sensitive), and working it out in the app (breaks "server is the source of truth").

### Tabs follow the `shop_enabled` switch, which is off on staging

- **What:** As addendum F.9 says, Shop and Me only show when `shop_enabled` is on. With it off, Learn is the only screen, there's no tab bar, and a settings button on Learn opens Account. Until phase 5b, the Shop tab says plainly that the shop isn't open.
- **Note:** `supabase/migrations/20261202000000_foundations.sql` points to `docs/guides/turn-the-shop-on-or-off.md`, which isn't written yet (phase 5b).

### The app is hosted with EAS Build and EAS Update (2026-12-11)

- **What:** Test iPhones run a real **staging build** (internal distribution, the `staging` profile in `eas.json`) instead of Expo Go. Code changes go out as **EAS Updates** on the `staging` channel. The Expo project is **@ronanccs-team/scaffold** (ID `bea8e5e8…`), the account that holds the Apple team. Updates match builds by app version (`runtimeVersion` policy `appVersion`).
- **Why:** The owner wanted the app to run without their Mac. Real builds also return to `scaffold://` after Google sign-in, which ends the Expo Go Wi-Fi workaround. Expo's current docs no longer describe opening EAS Updates in Expo Go.
- **Cost:** Apple Developer Program US$99/yr (now paid). Expo's free plan for builds and updates.
- **Rejected:** Expo Go plus EAS Update (not documented as supported any more); a personal-account Expo project (`@ronancc/scaffold` was created by mistake and isn't used, so it's safe to delete on expo.dev).
- **Note:** Builds set `SENTRY_DISABLE_AUTO_UPLOAD=true` (Expo's preview environment) until Sentry has a project and an auth token. Otherwise the build would fail trying to upload crash-report files.

## Phase 2: finishing (2026-12-11)

### Guests are Supabase anonymous users, and saving links Google

- **What:** "Get started" calls Supabase's anonymous sign-in. "Save with Google" uses `linkIdentity`, which adds Google to the same account. The user ID stays the same, so XP and the streak carry over with no copying.
- **Why:** Copying a guest's data into a new account (a "merge") is complicated and easy to get wrong. Linking keeps one account all the way through.
- **Rejected:** A separate guest account plus a merge function.

### A Google account that's already used can't take a guest's progress

- **What:** If a guest tries to save to a Google account that already has a Scaffold account, the app explains this and suggests deleting the guest account, then logging in.
- **Why:** Merging two accounts' streaks and XP needs rules the owner hasn't decided (whose streak wins?). It's rare at this stage, because guests are new users.
- **Revisit:** If testers hit this often.

### Guests can't log out

- **What:** Account hides **Log out** for guests. They get **Save with Google** and **Delete account** instead.
- **Why:** A guest who logs out can never get back into that account, so they'd lose their progress without realising.

### Delete account is a database function, not a server function

- **What:** `delete_my_account()` is a Postgres function that deletes the caller's own login. Their data goes with it automatically (cascading deletes).
- **Why:** It's one small, tested SQL function, with no extra service to deploy or pay for.
- **Rejected:** A Supabase Edge Function using the service-role key (more moving parts for the same result).
- **Later:** When RevenueCat arrives (phase 6), deleting an account must also handle the subscription record. Note it then.

### No CAPTCHA on guest sign-up yet

- **What:** Anonymous sign-ins are limited to 30 an hour per IP address (Supabase's default), with no CAPTCHA.
- **Why:** A CAPTCHA adds friction and setup that isn't needed for internal testing.
- **Revisit:** Before public launch. Supabase recommends a CAPTCHA (for example Cloudflare Turnstile, free) for anonymous sign-ins.

### The Maestro sign-in and deletion flows haven't been run

- **What:** The plan's phase 2 finish line is "the Maestro auth and deletion flows pass". Maestro (automated tap-through tests) needs an iOS simulator (part of Xcode, which isn't installed) or an Android emulator. The screens are covered by component tests instead, and the database deletion by SQL tests.
- **To do:** Install Xcode (free, about 15 GB) and Maestro, then write and run the flows. Tracked as open, not done.

## Phase 3: content system (2026-12-12)

### Each unit is stored as one document

- **What:** `content_units.document` holds a whole unit (lessons and exercises) as JSON, in the same shape as the content schema and the YAML files. The plan listed separate `courses`, `units`, `lessons` and `exercises` tables. The owner approved this change.
- **Why:** Reviews approve a whole unit, so one fingerprint per unit makes "has it changed since approval?" a single comparison. Release-building, export and YAML push and pull are simpler too.
- **Rejected:** Separate tables. They allow finer-grained editing, but every approval, release and export would have to stitch rows back together.
- **Trade-off:** Two people can't edit different lessons in the same unit at the same time. The second save is refused with "someone else changed this unit", not silently lost.

### Releases are frozen, numbered files behind one pointer

- **What:** Publish builds an immutable release from approved copies only, uploads `releases/N.json` (add-only storage), and then moves `content_current`. Rollback moves the pointer. Older apps get the newest release they can read.
- **Why:** The owner had lessons go missing or stale in a previous app. Mutable files with the same name and half-finished publishes are the usual causes, and this design rules both out.
- **Rejected:** Serving lessons straight from the tables (the app would see work in progress and half-saved edits), and one overwritten `lessons.json` (stale caches).

### Fingerprints are worked out by the database

- **What:** `content_hash(doc)` is the SHA-256 of the stored JSON's text form. Only the database computes it, and the editor and CLI just pass it back.
- **Why:** The database stores JSON in its own normalised form, so a fingerprint computed elsewhere could differ for the same content.

### Content is validated by the schema in the editor and CLI; the database checks the basics

- **What:** The full Zod rules run in the admin panel, the CLI and the app. The database itself checks only the basic shape (ID, schema version, has lessons).
- **Why:** The rules are written in TypeScript and the database can't run them. Only staff can write content, and the app validates every release again before using it.

### Commits in this project are signed as ronanccorbett-coder (2026-12-11)

- **What:** This repo's git identity (`git config --local user.name/user.email`) is the GitHub account **ronanccorbett-coder**, using GitHub's private noreply address. Earlier commits were signed with a school email linked to a different GitHub account (Ronan-CC).
- **Why:** Vercel's free (Hobby) plan only deploys commits made by the account that owns the Vercel project. Commits by Ronan-CC were refused ("Git author must have access to the project").
- **Watch out:** A new Mac, or a fresh clone, needs the same two settings before committing. Otherwise Vercel will refuse the deploy again.

### Admin access needs two-step login, enforced by the database (2026-12-11)

- **What:** `has_admin_role()` returns true only when the session is **aal2**, meaning the person has entered an authenticator-app code. Every admin rule in the database uses it. The admin site also sends people to set up or enter their code, but that's for showing the right screen. The database is the lock.
- **Why:** Prompt §14 requires two-factor login for admins. Checking it in the database means a password-only or stolen Google session can't read drafts or publish, even by going around the website.
- **Rejected:** Checking only in the website (one bug away from bypass).

### The admin panel turns off Next.js "Cache Components" (2026-12-11)

- **What:** `cacheComponents` is off in `apps/admin/next.config.ts`.
- **Why:** Every admin page depends on who's signed in, so nothing can be cached or pre-built. Cache Components would require wrapping every signed-in page in loading boundaries for no benefit.

### Design tokens moved to `packages/shared` (2026-12-11)

- **What:** `packages/shared/src/design-tokens.ts` is now the one design-tokens file. The app re-exports it from `apps/mobile/src/design/tokens.ts`, and the admin panel turns it into CSS variables.
- **Why:** The admin panel (and its phone preview) must use exactly the same colours as the app, and the rule is "every style value comes from the design-tokens file".

### The admin site on Vercel points at staging for now (2026-12-11)

- **What:** https://admin-scaffold.vercel.app uses the **staging** Supabase project and shows a STAGING banner.
- **Why:** There's no production Supabase project yet. When there is, either point this site at production and add a separate staging admin site, or add a staging-to-production "promote" step (still to design).

### Answer marking and lesson flow are shared code (2026-12-18)

- **What:** How answers are marked (`check.ts`) and how a lesson runs, with wrong answers repeated once at the end (`flow.ts`), live in `packages/content-schema`. The editor's preview uses them now, and the app's lesson player will use them in phase 4.
- **Why:** If the preview and the app marked answers differently, authors would test one thing and learners would get another. One copy, tested once, can't disagree with itself.
- **Rejected:** Writing the marking twice (once for the web, once for the phone).

### The editor saves when you press Save, not automatically (2026-12-18)

- **What:** Changes stay in the browser until **Save** (or Cmd+S). Leaving with unsaved changes asks first.
- **Why:** Each save of an approved unit sends it back to draft, and every save is a line in the audit log. Autosave would reset approvals on every keystroke and flood the history. An explicit save is also simpler to reason about when two people edit.
- **Rejected:** Autosave every few seconds.

### Cards are reordered with up and down buttons, not drag and drop (2026-12-18)

- **What:** Lessons, cards, steps and options move with ↑ and ↓ buttons.
- **Why:** Simpler, works with a keyboard and screen readers, and needs no extra library. Drag and drop can be added later if authors want it.

### Drafts may be unfinished; review needs them finished (2026-12-18)

- **What:** The database only checks a draft's basic shape, so authors can save half-written units. The full content rules are shown live in the editor, and (next piece) sending for review and approving will refuse a unit that breaks them.
- **Why:** Writing a lesson takes several sittings. Forcing every save to be perfect would lose work.

### The phone preview is a close copy, not the real app (2026-12-18)

- **What:** The admin panel draws cards with web code that uses the app's design tokens, sizes and marking rules. It's not the React Native app itself.
- **Why:** Running the real app inside a web page (React Native Web) would pull the whole app into the admin site for a small gain. Marking, flow and wording are shared exactly; only fonts and animations differ.
- **Rejected:** Embedding the app with React Native Web.

### The lesson player comes before the editor's review and publish screens (2026-12-19)

- **What:** At the owner's request, the app's lesson player and lesson download (phase 4) were built before the admin panel's review, publish and rollback screens (the rest of phase 3).
- **Why:** The owner wanted to tap through a lesson on the iPhone sooner. A dummy test unit, published by a script through the real pipeline, fills the gap until the publish screens exist.
- **Flagged:** This bends "finish a phase before starting the next". Phase 3's review and publish screens are still to do, and both phases are reported as unfinished.

### A dummy test unit is allowed on local and staging only (2026-12-19)

- **What:** `tests/fixtures/content/staging-test-unit.json` is titled "TEST UNIT: not real content", has no money teaching, and is published by `scripts/content/publish-test-unit.ts`, which refuses production. It must be removed with `--remove` before launch.
- **Why:** CLAUDE.md bans AI-written lesson content and demo modules in the app. This is neither: it's a labelled test fixture (allowed in `tests/fixtures/`) with dummy questions like "which one is the letter B?", and it never ships to production. The owner chose this option.
- **Rejected:** Bundling test lessons into the app (that's a demo module), and writing realistic money lessons (AI-written content).

### The test-unit script uses two test bots that log in like real admins (2026-12-19)

- **What:** The script creates `test-author-bot` and `test-reviewer-bot` accounts and logs each in with a fresh random password and a fresh authenticator code (TOTP worked out in the script). They go through the same database functions and rules as real admins, including no self-approval.
- **Why:** It tests the real pipeline, and adds no back door. The alternative was a special database function that skips the rules, which would be a security hole.
- **Cost/risk:** It needs the staging secret key in the git-ignored root `.env`. That key never goes in the app.

### The app stores the release with AsyncStorage (2026-12-19)

- **What:** The downloaded release text, its number and fingerprint are kept in AsyncStorage (`scaffold.content.release.v1`), and checked again on every load.
- **Why:** It was already in the installed iPhone build, so this ships as an over-the-air update with no rebuild. Releases are small (well under a megabyte), and the 5 MB bucket limit keeps them that way.
- **Rejected:** expo-file-system files (more code for no gain at this size) and SQLite (overkill).

### The Learn tab lists lessons plainly for now (2026-12-19)

- **What:** Units appear as cards with a tappable row per lesson.
- **Why:** The Duolingo-style path needs to know which lessons are done, current or locked, and that needs lesson completion (phase 5). Showing a path with made-up states would be faking it.

### The service role is granted the admin tables explicitly (2026-12-19)

- **What:** Migration `20261219000000_service_role_admin_grants.sql` gives the service role select, insert and update on `admin_roles` and `admin_profiles`, and nothing else.
- **Why:** Newer Supabase projects (like staging) no longer give the service role access to new tables automatically. The local copy still does, so this only showed up on staging. The test-unit script needs these two tables to set up its bots.
- **Rejected:** Granting the service role everything (more than anything needs).

### Authenticator setup names itself "Scaffold admin" (2026-12-19)

- **What:** Enrolling an authenticator passes `issuer: 'Scaffold admin'`.
- **Why:** Without it Supabase uses the project's Site URL as the name, and ours is `scaffold://` (for the phone app's sign-in). Supabase can't make a QR code from that, so authenticator setup failed on staging. This would have blocked the owner's own admin login.

### Three more card types: fill the gap, select all, sort into two groups (2026-12-19)

- **What:** `fill_blank`, `select_all` and `sort_buckets` join the original 7 (prompt §5). All are tap-only and one-handed. Marking and "correct answer" text are shared code, used by both the app and the editor preview.
- **Why:** The owner asked for more question types. These three suit money topics (for example sorting costs into "Can claim" / "Can't claim") and need no dragging or typing.
- **Format rule:** They were added to content format (schema) version 1 because nothing is launched yet. **After launch, any new card type needs a new schema version**, so older apps keep getting releases they can read (`get_release_for_app`). Until then, an old app that meets an unknown type rejects that release and keeps its previous lessons, so nothing breaks either way.

### Lesson animations, with Reduce Motion respected (2026-12-19)

- **What:** In the app (Reanimated): cards fade in with a small nudge from the right, the feedback sheet fades up, wrong answers give a short shake, answer tiles press in slightly with a light haptic tick, the progress bar glides, and the end-screen score counts up. Everything is short (120–220 ms) and eased, with no springs. A first version used springy full-screen slides; the owner found them slow and messy, so they were replaced. With Reduce Motion on, slides and shakes are replaced by fades or skipped, and the score appears at once. The editor preview has matching CSS animations, off under "reduce motion". Timings and distances come from the `motion` design tokens.
- **Why:** Addendum D asks for "bouncy but fast feedback". Prompt §12 needs Reduce Motion support.
- **Testing:** Tests use a small stand-in for Reanimated (`apps/mobile/jest.setup.js`), because the library's own test stand-in doesn't load under jest-expo. Animations finish instantly in tests, and everything else runs normally.
