# Scaffold: MVP Build Prompt

> Paste this whole file into Claude Code at the root of an empty repo.
> Claude: read everything first, then follow "How to work" exactly. Do not start coding until I approve your plan.

---

## 0. How to work (read first)

1. **Plan before you build.**
   - Reply first with a written plan: folder structure, data model, the screens list, the content schema, and any question in section 18 you need answered.
   - Wait for my approval.
2. **Build in the phases in section 17.**
   - Finish one phase, run every check listed for it, then stop and give me:
     - what you built
     - how to test it on my phone
     - anything you were unsure about
   - Don't start the next phase until I say go.
3. **Simplicity beats cleverness.**
   - If a choice makes the app or the codebase harder to understand, choose the simpler option.
   - Record every non-obvious decision in `docs/decisions.md`: one short entry each, covering what you decided, why, and the alternative you rejected.
4. **Never fake completeness.**
   - No placeholder logic presented as finished, no `// TODO: implement` hidden behind a working-looking screen, no hard-coded success.
   - If something isn't built, the UI must not pretend it is, and you must tell me.
5. **I develop on Windows (PowerShell).** Every command in the README must work there. iOS builds go through EAS Build in the cloud. I don't have a Mac.

---

## 1. Product summary

**Scaffold** is a mobile app that teaches NZ tradies and apprentices the money skills nobody teaches on site:
- GST
- putting tax aside
- ACC levies
- pricing a job
- cash flow
- going out on your own

It's structured like Duolingo:
- short lessons (2–3 minutes, about a smoko break)
- a path of units
- XP
- a big daily streak

Everything interactive lives **inside lessons** as exercise types. There is no separate simulation, market or mini-game.

**Who it's for**
- Apprentices aged 16+.
- Young tradies thinking about going solo, and new sole traders.
- They use their phones on site, often in sunlight, sometimes wearing gloves or with dirty hands, often with poor signal, and in short breaks.

**Business model (built now, switched on later)**
- Freemium: a free core with an optional paid tier through in-app purchases.
- Sponsor or ad slots, switched off at launch.
- The MVP builds the foundations for both, with everything switched off by remote flags.

---

## 2. Non-negotiable principles

1. **Nothing is ever hard to understand.**
   - Every screen has one obvious main action.
   - No screen needs a tutorial, a tooltip tour or an instruction paragraph.
   - If a first-time user could hesitate, redesign the screen; don't explain it.
2. **Built for tradies.**
   - Minimum tap target 56×56 pt, primary buttons full width at the bottom of the screen.
   - Body text at least 18 pt, high contrast, readable in direct sunlight.
   - Short sentences. Plain NZ English and real trade language (smoko, invoice, job, ute), never banking jargon without explaining it.
   - Lessons playable one-handed.
3. **Education, never advice.**
   - Scaffold teaches how things work. It must never tell a specific user what they should do with their money.
   - In NZ, financial advice requires a licence.
   - Calculators show "what this works out to", with a short "This is an estimate to help you learn, not financial advice" line.
   - Never use the word "advice" in marketing copy or UI except in that disclaimer.
4. **Content is human-made and professionally checked.**
   - No AI-generated lesson content in the MVP.
   - Every module must pass a recorded professional review before it can be published (section 7).
5. **App Store quality from day one.**
   - Production-grade code, error handling, accessibility and privacy.
   - Must pass Apple App Store and Google Play review (section 15).
6. **Inspired by Duolingo's structure, not its look.**
   - Do not copy Duolingo's colours, owl, fonts, sounds or illustrations.
   - Scaffold has its own identity (section 4.9).

---

## 3. Core loop

Open app → see your streak and next lesson → tap **Continue** → do a 2–3 minute lesson → earn XP, extend the streak → get a reminder tomorrow → repeat.

Every design decision should make this loop faster and more satisfying.

---

## 4. Screens and flows (MVP)

### 4.1 First launch: try before sign-up
- Open with a single welcome screen:
  - the Scaffold logo
  - one line: "Money skills for the trades. 3 minutes a day."
  - two buttons: **Get started** and **I already have an account**
- **Get started** creates an anonymous (guest) session and drops the user straight into the first published lesson. No forms first.
- After the first lesson's completion screen, prompt: "Save your progress". Options:
  - Sign in with Apple
  - Continue with Google
  - Continue with email (one-time code)
  - **Not now**
- Upgrading from guest must keep all progress, XP and streak.
- Ask exactly two things during sign-up, each on its own screen:
  1. **First name** (optional)
  2. **"Are you 18 or over?"** (Yes/No), stored as `is_adult`. This controls ads and sponsored content: always off for under-18s.
- Ask for notification permission only after the first completed lesson, with a pre-prompt screen explaining the benefit ("We'll remind you so you don't lose your streak"). Never cold-prompt.

### 4.2 Log in
- Sign in with Apple, Google, and email with a 6-digit one-time code (Supabase Auth). No passwords in the MVP.
- Clear, friendly errors ("That code's expired, we've sent a new one").

### 4.3 Home
From top to bottom:
1. **Large streak tracker**
   - The hero of the screen: a big flame-style streak counter with the day count and this week's 7 days as ticks.
   - Shows streak freezes held.
   - Tapping it opens a simple streak detail sheet (current, longest, freezes, how streaks work in two lines).
2. **Current module card**
   - Module name, a progress ring (lessons completed out of total) and one big **Continue** button that opens the next lesson.
3. **The path**
   - A vertical Duolingo-style path of lesson nodes for the current unit: completed, current (highlighted, pulsing) and locked.
   - Earlier units are collapsed above; later units are shown locked below.
4. **Small XP total** in the top bar.

**Empty state.** There are no demo modules. If no published content exists, Home shows a clean, friendly state: "New lessons are on the way. We'll let you know." Nothing is broken and no errors appear.

### 4.4 Lesson player
- **Top:** a thin progress bar and a close (X) button. Quitting confirms: "Leave this lesson? Progress in this lesson won't be saved."
- One exercise per screen; a **Check** button pinned to the bottom, disabled until an answer is given.
- **Feedback sheet** slides up:
  - Correct: green, haptic, short praise.
  - Incorrect: shows the correct answer plus a one or two sentence explanation written by the content author.
  - A **Continue** button.
  - A small "Report a problem" link (section 14).
- Exercises answered wrong are repeated once at the end of the lesson, as Duolingo does.
- Teaching cards (`info_card`) can appear between exercises to introduce an idea in at most 40 words, with an optional simple image.

### 4.5 Lesson complete
- XP earned, accuracy, a streak animation if the streak was extended today, and one **Continue** button back to Home.

### 4.6 Account
- First name (editable), email or linked sign-in method.
- Daily reminder: on/off and time picker. Default 12:00 (smoko); the user can change it.
- Streak freezes held.
- Plan: shows "Free". Includes an **Upgrade** entry point, hidden while the paywall flag is off, and **Restore purchases**.
- Privacy policy, Terms, Contact support (mailto).
- **Log out.**
- **Delete account.** Required by Apple. Two-step confirm, then a server-side function deletes the auth user and all personal data. Must work for every sign-in method.

### 4.7 Paywall (built, hidden behind a flag)
- A simple single screen listing premium benefits, with prices pulled live from RevenueCat offerings, a purchase button, restore purchases, and terms and privacy links.
- Premium benefits are placeholders configured in remote config, e.g. "Unlimited streak freezes", "Ad-free".
- Entitlements are checked through one hook: `useEntitlement('premium')`.

### 4.8 Sponsor and ad slot (built, switched off)
- One `<SponsorSlot placement="lesson_complete" />` component that renders **nothing** unless:
  - the remote flag is on, **and**
  - the user is not premium, **and**
  - `is_adult === true`
- MVP renders an internal "house" sponsor card from remote config, for future sponsors like trade merchants or accounting apps.
- **Do not integrate an ad SDK in the MVP.** Leave a clearly documented adapter interface (`AdProvider`) so Google AdMob can be added later with:
  - strict category blocking: no lending, BNPL, gambling, crypto or get-rich-quick
  - App Tracking Transparency handling
- Never place ads inside a lesson, only on the lesson-complete screen.

### 4.9 Visual identity
- **Theme:** scaffolding and site gear. Bold, chunky and confident. Hi-vis accent colour (safety orange or yellow) on a dark charcoal or clean light base, with plenty of contrast.
- Support system light and dark mode.
- Rounded, chunky 3D-press buttons (Duolingo-style tactility, our own colours).
- Haptics on correct, incorrect and completion.
- Subtle, fast animations (Reanimated). Respect "Reduce Motion".
- Put all colours, spacing, radii and type sizes in a single design-tokens file. No hard-coded styles in screens.

---

## 5. Exercise types (MVP)

Each type has a strict schema (section 7.2), a player component, and unit tests for answer checking.

| Type | What the user does | Notes |
|---|---|---|
| `info_card` | Reads a short teaching card, taps Continue | ≤ 40 words, optional image, no scoring |
| `multiple_choice` | Picks 1 of 2–4 options | Options can be shuffled (author can lock order) |
| `true_false` | Taps True or False | Big two-button layout |
| `number_input` | Types a number (e.g. "GST on a $1,000 job?") | Numeric keypad, `$` and `%` aware, author-set tolerance |
| `match_pairs` | Matches 3–5 left items to right items | Tap-to-pair, no drag required |
| `order_steps` | Puts 3–6 steps in the right order | Tap to place; drag optional |
| `calculator` | Enters their own numbers and sees a result | Not scored. Formula from a **safe whitelisted expression evaluator** (never `eval`). Always shows the education disclaimer. |

Every scored exercise has a required `explanation` shown on incorrect answers.

---

## 6. Gamification rules

- **XP:** 10 XP per completed lesson, plus 5 XP for 100% accuracy. Stored as an append-only `xp_events` log so the rules can change later.
- **Streak**
  - A day counts when the user completes at least one lesson on their **local calendar date**, using their stored IANA timezone, updated from the device.
  - The streak extends at most once per day.
  - Missing a day resets it to 0, unless a freeze is available.
- **Streak freezes**
  - Earn 1 freeze for every 7 consecutive days; hold a maximum of 2.
  - A freeze is used automatically on a missed day and the user is told next time they open the app ("Your streak freeze saved your 12-day streak").
- **The server is the source of truth.**
  - Lesson completion, XP and streak are calculated in a single Postgres function (`complete_lesson`) called through Supabase RPC.
  - The client shows optimistic UI but never decides the streak.
- **Offline**
  - Lessons from cached content can be completed offline.
  - Completions go into a persistent local queue (with the device timestamp and timezone) and sync automatically when back online.
  - The server validates timestamps sensibly: reject future dates and anything older than 48 hours.
- **Reminders**
  - One daily local notification at the user's chosen time, skipped if they've already done a lesson today.
  - Copy rotates through a short list of friendly lines written in the content system (e.g. "Smoko's a good time for a 3-minute lesson 🦺").
- **Designed for, not built:** hearts/lives, leaderboards, friends, badges. The data model and code structure must allow these to be added without migrations that break existing data.

---

## 7. Content system: the heart of the app

### 7.1 Model (inspired by how Duolingo separates content layers)

```
Course  (e.g. "Money for Tradies"; the model supports many courses, the MVP UI shows one)
 └─ Unit / Module (e.g. "GST basics")         title, description, icon, order
     └─ Lesson (e.g. "What GST actually is")  title, order, target length
         └─ Exercise pool                     typed exercises, order or selection rules
```

- A lesson holds an **exercise pool** plus a `selection` rule:
  - MVP: `{ mode: "fixed" }` plays all in order.
  - The schema must also allow `{ mode: "sample", count: n }` for later, so a future "session generator" can pick exercises per user, as Duolingo does.
- Record every exercise attempt (`exercise_attempts`: exercise id, content version, correct/incorrect, time taken). This feeds a content-quality dashboard: which exercises people fail or quit on.

### 7.2 One schema, shared everywhere
- A single package, `packages/content-schema`, defines every content type with **Zod**: course, unit, lesson, exercise variants, calculator formulas.
- The mobile app, admin panel, CLI and database validation all import from it.
- Nothing can be saved, uploaded or published that fails validation.
- Exercises use stable IDs (slugs plus a short random suffix) so analytics and progress survive edits.

### 7.3 Two ways to create content, one pipeline

**Path A: Developer upload (content-as-code)**
- Modules live in the repo at `content/<course>/<unit>/<unit>.yaml`, with one YAML file per unit that is easy for humans to read and diff.
- CLI commands, run from the repo root, that work on Windows:
  - `npm run content:new -- --unit "GST basics"` scaffolds a correctly structured empty unit file with one example of each exercise type, commented out.
  - `npm run content:validate` validates every file against the schema with clear, line-numbered errors.
  - `npm run content:push -- --env staging|production` uploads changed units as **drafts** (never directly published), using a service key from `.env` that is never committed.
- CI runs `content:validate` on every pull request.
- The `content/` folder ships **empty**, apart from a README explaining the format. **No demo or sample modules.**
- Test fixtures for automated tests live in `tests/fixtures/` and are never pushed to any database.

**Path B: Admin panel (for non-developers)**
- A small Next.js web app (`apps/admin`), protected by Supabase Auth plus an `admin_roles` table with the roles `author`, `reviewer` and `publisher`.
- Lists units, lessons and exercises, with simple form-based editing for every exercise type, reordering and live validation.
- Includes a **phone-sized live preview** that renders the exercise using the same components and logic as the app (shared package). If that's too complex in the MVP, use a pixel-faithful web preview and record the decision.
- Content pushed from the CLI appears here as drafts and can be edited, and the reverse also works.
- Include an export-to-YAML button so the repo can stay the source of truth if I want.

**Shared workflow (both paths)**
1. **Draft:** any author can edit.
2. **In review:** submitted for professional review.
3. **Approved:** a reviewer approves it. Record:
   - reviewer name
   - qualification or role (e.g. "Chartered Accountant")
   - date and notes, stored in `content_reviews`
   - which content hash they approved, so any later edit sends it back to draft
4. **Published:** a publisher publishes. This creates an **immutable release**: a versioned JSON bundle of all published content, stored in Supabase Storage, plus a `content_releases` row.
5. **Rollback** to any previous release with one click.

### 7.4 Delivery to the app
- On launch and pull-to-refresh, the app asks for the latest release version. If it's new, the app downloads the bundle, validates it with the shared schema and caches it on device.
- If the bundle fails validation, keep the previous one and report the error to Sentry.
- New lessons go live **without an App Store update**.
- Progress refers to stable IDs plus the release version, so it survives content edits.

---

## 8. Monetisation foundations

- **RevenueCat** (`react-native-purchases`) for App Store and Google Play subscriptions.
  - One entitlement, `premium`.
  - Configure products in sandbox only for the MVP.
  - Add a RevenueCat webhook to a Supabase Edge Function that mirrors entitlement status into `subscriptions`.
- **Remote config** table (`app_config`, read-only to clients) with flags. All default to off/false:
  - `paywall_enabled`
  - `sponsor_slot_enabled`
  - `premium_benefits` (list)
  - `reminder_copy` (list)
  - `min_supported_app_version`, for a forced-update screen
- Free users get everything in the MVP. Nothing is locked until I decide what premium includes.

---

## 9. Tech stack

| Layer | Choice |
|---|---|
| Mobile app | **Expo (latest SDK) + React Native + TypeScript (strict)**, **Expo Router** for navigation |
| State | **TanStack Query** for server state; **Zustand** for small local UI state |
| Local storage | **expo-sqlite** (or MMKV) for the cached content bundle and offline completion queue; **expo-secure-store** for tokens |
| Animation and feel | **react-native-reanimated**, **expo-haptics** |
| Backend | **Supabase**: Auth (Apple, Google, email one-time code, anonymous), Postgres with **Row Level Security on every table**, Storage for content bundles, Edge Functions (account deletion, RevenueCat webhook) |
| Admin panel | **Next.js (App Router) + TypeScript** on **Vercel**, using Supabase |
| Payments | **RevenueCat** |
| Notifications | **expo-notifications** (local scheduled reminders in the MVP) |
| Errors | **Sentry** (`@sentry/react-native`, plus Next.js SDK in admin) |
| Product analytics | **PostHog**. Events only, no names or emails in event properties. |
| Builds and releases | **EAS Build** (cloud iOS builds, no Mac needed), **EAS Submit**, **EAS Update** for over-the-air JS fixes |
| Repo | npm workspaces monorepo: `apps/mobile`, `apps/admin`, `packages/content-schema`, `packages/shared`, `supabase/` (migrations, functions, seed for local dev only), `content/`, `docs/` |
| Testing | **Jest + React Native Testing Library** (units and components), **Maestro** (end-to-end flows on device/emulator), Supabase SQL tests for `complete_lesson` and RLS |
| CI | **GitHub Actions**: typecheck, lint (ESLint + Prettier), unit tests, `content:validate`, Supabase migration check |

**Budget constraint:** everything must run on free tiers until launch. Expected costs are Supabase US$25/mo when needed, Apple Developer US$99/yr and Google Play US$25 one-off. Flag any choice that adds a cost.

---

## 10. Data model (starting point: refine in your plan)

- `profiles`: id (= auth uid), first_name, is_adult, timezone, reminder_enabled, reminder_time, created_at
- `courses`, `units`, `lessons`, `exercises`: working (draft) content, with status, content_hash, updated_by, updated_at
- `content_reviews`: target id, content_hash, reviewer_name, reviewer_role, decision, notes, reviewed_at
- `content_releases`: version, bundle_path, published_by, published_at, notes
- `lesson_completions`: user_id, lesson_id, release_version, accuracy, completed_at_local_date, completed_at
- `xp_events`: user_id, amount, reason, created_at
- `streaks`: user_id, current, longest, last_active_local_date, freezes_held
- `exercise_attempts`: user_id, exercise_id, release_version, correct, duration_ms, created_at
- `subscriptions`: user_id, entitlement, status, expires_at, source
- `app_config`: key, value (json)
- `content_reports`: user_id, exercise_id, release_version, reason, message, status, created_at
- `audit_log`: actor, action, target, before_hash, after_hash, created_at
- `admin_roles`: user_id, role

**RLS:** users can read and write only their own rows. Content tables are readable by clients only through published releases. Admin tables are accessible by admin roles only. Write SQL tests proving this.

---

## 11. Security and privacy

- NZ Privacy Act 2020 compliant.
  - Collect the minimum: first name (optional), email or sign-in ID, the over-18 flag, timezone and learning activity.
  - No date of birth, phone number or location.
- No personal data in analytics or Sentry (scrub emails and names).
- Secrets only in EAS secrets, Vercel env vars or `.env` files (git-ignored), with `.env.example` committed.
- Service-role keys are never shipped in the app.
- Account deletion removes auth, profile, progress and attempts. Anonymised aggregate analytics may remain; say so in the privacy policy.
- Write a plain-English `docs/privacy-policy.md` and `docs/terms.md` draft for my lawyer to review, and host them on the admin domain at public URLs.

---

## 12. Quality bar (definition of "professional")

- TypeScript strict, with no `any` unless commented why.
- ESLint and Prettier clean.
- Every screen handles **loading, empty, error and offline** states with friendly copy and a retry.
- **Accessibility**
  - every interactive element labelled for VoiceOver and TalkBack
  - Dynamic Type supported up to at least 1.3×
  - WCAG AA contrast
  - Reduce Motion respected
  - no information conveyed by colour alone (always an icon or text too)
- **Performance**
  - cold start to Home under 2 s on a mid-range Android phone with cached content
  - lesson screens at 60 fps
  - content bundle typically under 1 MB
- **Tests**
  - answer checking for every exercise type
  - streak and freeze logic, including timezone edge cases and offline sync
  - RLS
  - Maestro flows:
    - guest → first lesson → save progress
    - log in → continue lesson → streak extends
    - account deletion
- A crash-free start: Sentry configured with source maps in both apps.
- A `README.md` that gets a new developer from clone to running on their phone in under 15 minutes on Windows.
- `AGENTS.md` describing the architecture, conventions and "how to add a new exercise type" step by step.

---

## 13. Documentation: anyone can understand and fix the app

The app must be fully documented so that **someone who can't code** (me, a future co-founder, a content writer or a support person) can understand how every part works and solve common problems without a developer.

**Rules**
- Write in plain English at about a Year 10 reading level. Explain every technical word the first time it appears, and link to `docs/glossary.md`.
- Documentation is part of "done". A phase isn't finished until its docs are written and match the code. If code changes, update the docs in the same commit.
- Every doc starts with: what this part does (2–3 sentences), where it lives (app screen, admin page, dashboard or file) and who usually needs it.
- Use step-by-step click paths for dashboards (e.g. "Supabase → Table Editor → `streaks` → search the user's email"), never "check the database".
- Include a simple diagram (Mermaid) wherever a flow has more than three steps.

**Required docs (in `docs/`, and readable inside the admin panel at `/docs`)**
- `README.md` (docs index): what Scaffold is, the map of all docs, and "start here if something's broken".
- `how-it-works/overview.md`: the whole system on one page. App, admin panel, Supabase, RevenueCat, Sentry and PostHog, and how they talk to each other, as a diagram.
- `how-it-works/<part>.md`, one per part:
  - sign-up and log-in, guest accounts, account deletion
  - lessons and exercise types
  - XP, streaks and freezes, including worked examples with timezones and offline use
  - reminders
  - the content pipeline: draft → review → publish → rollback, and how the app downloads content
  - payments and premium, remote config flags, the sponsor slot
  - analytics and error tracking
- `guides/` (how to do common tasks):
  - write and publish a module (admin panel)
  - write and publish a module (YAML + CLI)
  - add a reviewer
  - roll back content
  - turn the paywall or sponsor slot on or off
  - change reminder text
  - release a new app version
  - push an over-the-air fix
- `troubleshooting/` (runbooks, each in the format **Symptom → Likely causes → How to check → How to fix → When to call a developer**). At minimum:
  - "New lessons aren't showing in the app"
  - "Publish failed / content won't validate"
  - "A user's streak is wrong"
  - "A user can't log in / didn't get their code"
  - "Reminders aren't arriving"
  - "A purchase didn't unlock premium"
  - "The app is crashing" (how to read Sentry)
  - "A user wants their account or data deleted"
- `glossary.md`: every technical term used anywhere (e.g. RLS, release bundle, entitlement, EAS, migration).
- `content-style-guide.md`: for lesson writers. Reading level, tone, NZ and trade language, max lengths per exercise type, how to write good wrong-answer explanations, and the "education not advice" rules with examples of allowed and not-allowed wording.
- `decisions.md`: the decision log (see section 0).
- `AGENTS.md` (repo root): the developer and AI-agent guide. Architecture, conventions and how to add a new exercise type.

## 14. Operations and support

- **Three environments**
  - `local` (Supabase CLI on my machine)
  - `staging`
  - `production`
  - Separate Supabase projects, RevenueCat sandbox vs live, and EAS build profiles for each.
  - `content:push` and admin publishing default to staging.
- **Backups**
  - Document the backup situation for each Supabase plan.
  - Until on a paid plan, add a scheduled GitHub Action that takes a nightly database dump to a private, encrypted location.
  - Write the restore steps in `docs/troubleshooting/`.
- **Admin security**
  - Admin accounts require two-factor authentication (Supabase MFA).
  - Every content change, review, publish and rollback is written to an `audit_log` (who, what, when, before/after hash) and is viewable in admin.
- **"Report a problem" on every exercise**
  - A small flag link on the feedback sheet lets users report a confusing or wrong question, with optional text.
  - Reports go to a `content_reports` table and appear in an admin inbox linked to the exercise.
- **Support**
  - Account screen links to a support email.
  - Document how to handle NZ Privacy Act requests (a user asking for a copy of their data, or for corrections) using admin tools or SQL steps in plain English.
- **Analytics plan**
  - Define the event list in `docs/how-it-works/analytics.md` before instrumenting. At minimum:
    - app_open, lesson_start, exercise_answer, lesson_complete, lesson_quit
    - streak_extended, streak_freeze_used, streak_lost
    - signup_prompt_shown, signup_completed
    - reminder_opened, paywall_viewed
  - Build a simple PostHog dashboard showing:
    - D1, D7 and D30 retention
    - lesson completion rate
    - guest-to-signed-up conversion
    - average streak
    - most-failed and most-quit exercises
- **Monitoring**
  - Sentry alerts emailed to me for new crash types.
  - A weekly automatic email summary from Sentry/PostHog if possible on free tiers.

## 15. App Store and Google Play readiness checklist

- Sign in with Apple offered alongside Google (Apple guideline 4.8).
- In-app account deletion (Apple guideline 5.1.1(v)).
- Digital purchases only through Apple and Google in-app purchase (RevenueCat). No external payment links.
- Restore purchases button present.
- Privacy policy URL in the app and the store listings. App Privacy "nutrition label" and Google Data Safety answers drafted in `docs/store-listing.md`.
- No App Tracking Transparency prompt needed while ads are off. Document exactly what changes when ads are switched on.
- Age rating questionnaire answers drafted. The app suits 16+ apprentices; no ads or sponsored content for under-18s.
- App icon, splash screen, store screenshots plan, and short and long descriptions drafted in `docs/store-listing.md`.
- Forced-update screen driven by `min_supported_app_version`.
- Store name must be unique. Plan for a listing name like "Scaffold: Money for Tradies", and flag if it's taken.
- **Google Play new personal developer accounts** must run a closed test with a minimum number of testers (currently 12) for 14 continuous days before production access. Check the current rule. Plan phase 7 around this and tell me early so I can recruit testers.
- Works on small phones (iPhone SE size) through to large phones, portrait only. Tablets: functional, not optimised.

---

## 16. Out of scope for the MVP

- Hearts/lives, leaderboards, friends, badges, social sharing
- Any simulation, market, jobs or mini-games outside lessons
- AI tutor or AI-generated content
- Live ads or an ad SDK; live paid products (sandbox only)
- Learner web app (admin panel only on web)
- Multiple languages (design copy to allow te reo Māori later)
- Push notifications from the server (local reminders only)

---

## 17. Build phases and what "done" means

Stop after each phase for my review. **Every phase is only done when its docs (section 13) are written and accurate.**

1. **Foundations**
   - Monorepo, tooling, CI, design tokens, local/staging/production environments, Supabase migrations, RLS, Sentry, PostHog, EAS configured, nightly backup job, docs skeleton (section 13).
   - **Done when:** CI is green, and the app runs on my phone via Expo Go or a development build showing the welcome screen.
2. **Auth and account**
   - Guest sessions, Apple, Google and email code sign-in, guest upgrade keeping data, the two sign-up questions, Account screen, log out, delete account (server function).
   - **Done when:** Maestro flows pass for sign-up, log-in and deletion.
3. **Content system**
   - Shared Zod schema, the `content:new`, `content:validate` and `content:push` CLI, the admin panel (roles, editing, preview, review workflow, publish, rollback), release bundles in Storage.
   - **Done when:** I can create a unit in YAML, push it, review and approve it in admin, publish it and roll it back, and invalid content is rejected with clear errors.
4. **Lesson engine**
   - All 7 exercise types, the lesson player, feedback sheet, retrying wrong answers, the completion screen, content bundle download, caching and validation.
   - **Done when:** every exercise type has passing tests, and a unit I publish from admin is playable on my phone without an app update.
5. **Home, XP and streak**
   - Home layout with the large streak tracker and the current-module card, the path, the `complete_lesson` function, freezes, the offline completion queue, local reminders, and the empty state when no content is published.
   - **Done when:** streak tests pass, including timezone and offline cases, and the empty state looks intentional.
6. **Monetisation foundations**
   - RevenueCat sandbox, entitlement hook, paywall screen, webhook mirror, remote config flags, `SponsorSlot` with the adult and premium rules, the ad adapter interface (no SDK).
   - **Done when:** flipping `paywall_enabled` in the database shows and hides the paywall live, and a sandbox purchase unlocks `premium`.
7. **Polish and store readiness**
   - Accessibility pass, performance pass, animations and haptics, the section 15 checklist, privacy and terms drafts, store listing drafts, README and AGENTS.md, a final docs review where you follow every troubleshooting runbook against staging to prove it works.
   - **Done when:** a TestFlight build and a Google Play internal testing build are uploaded through EAS Submit, and the full checklist is ticked with evidence.

---

## 18. Ask me before assuming

- Exact brand colours, logo and font if I have them. If not, propose 2 options in phase 1.
- Who the content reviewer will be (name and qualification format).
- Default reminder time and the reminder copy.
- Whether the admin panel should be the source of truth, or YAML in the repo (default: both, synced by export/import).
- Anything in this prompt that conflicts with an Apple or Google guideline, or with simplicity: flag it, don't silently pick.
