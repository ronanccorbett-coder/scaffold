# Scaffold MVP — Build Plan

> **Reconstruction note.** This file was recreated from `SCAFFOLD_MVP_PROMPT.md` and
> `SCAFFOLD_MVP_ADDENDUM.md` after the original plan was lost. It is written to be
> consistent with every place the addendum refers back to the plan (the numbered
> **flags**, the **Q1–Q11** questions, "no tab bar", and the phase placements). The
> flag numbering in section 12 is inferred from the addendum's cross-references
> (it resolves flags 3, 10 and 15 and keeps the rest) and may not match the original
> wording exactly.
>
> This plan reflects the **pre-addendum** state: where it proposes a default that the
> addendum later overrides (reminder time, offline window, navigation, badges), the
> addendum wins. See `SCAFFOLD_MVP_ADDENDUM.md`.

---

## 0. How this plan is organised

Per the prompt's "How to work", this plan covers: folder structure, the data model,
the screens list, the content schema, the build phases, the questions I need answered
(section 18 of the prompt, expanded), and the things I'm flagging rather than silently
deciding. Nothing is built until this plan is approved.

**Precedence while building:** addendum → this plan → prompt.

---

## 1. Monorepo folder structure

npm workspaces monorepo. Everything runs on Windows/PowerShell; iOS builds go through
EAS in the cloud.

```
scaffold/
├─ apps/
│  ├─ mobile/                 # Expo + React Native + Expo Router
│  │  ├─ app/                 # file-based routes
│  │  ├─ src/
│  │  │  ├─ features/         # lessons, home, auth, account, shop…
│  │  │  ├─ components/       # shared UI (Button, Card, ProgressRing…)
│  │  │  ├─ exercises/        # one player component per exercise type
│  │  │  ├─ content/          # bundle download, cache, validation
│  │  │  ├─ sync/             # offline completion queue
│  │  │  ├─ state/            # Zustand stores
│  │  │  ├─ api/              # Supabase client, TanStack Query hooks
│  │  │  └─ design/           # tokens.ts (colours, spacing, radii, type)
│  │  └─ tests/               # Jest + RNTL; Maestro flows in e2e/
│  └─ admin/                  # Next.js (App Router) on Vercel
│     ├─ app/                 # /units, /lessons, /review, /docs, /dev/brand…
│     └─ src/
├─ packages/
│  ├─ content-schema/         # Zod schemas — the single source of content types
│  └─ shared/                 # pure logic shared by mobile + admin (answer checking,
│                             #   formula eval, streak/XP helpers, formatting)
├─ supabase/
│  ├─ migrations/             # SQL migrations (schema + RLS + functions)
│  ├─ functions/              # Edge Functions (account deletion, RevenueCat webhook…)
│  └─ seed/                   # LOCAL-DEV ONLY seed (never demo content in prod)
├─ content/                   # ships EMPTY apart from README (content-as-code lives here)
├─ docs/                      # all docs (also rendered at admin /docs)
├─ .github/workflows/         # CI + nightly backup
├─ .env.example
└─ README.md
```

Key rules:
- `packages/shared` holds **all logic that must behave identically** in the app, the
  admin preview, the CLI and tests — above all **answer checking** and the **calculator
  formula evaluator** (a safe whitelisted expression evaluator, never `eval`).
- `packages/content-schema` is imported everywhere. Nothing is saved, pushed or
  published that fails its Zod validation.
- No hard-coded styles in screens; everything references `apps/mobile/src/design/tokens.ts`.

---

## 2. Navigation and screens list

**Navigation (pre-addendum):** a single stack via Expo Router. **No bottom tab bar** —
the core loop is Home → Lesson → Complete → Home, and a tab bar adds a destination the
MVP doesn't need. Account is reached from a settings icon on Home.
*(Addendum F.9 overrides this: a 3-tab bar — Learn / Shop / Me — is added for the shop.)*

**Screens:**
- **Welcome** (first launch): logo, one line, Get started / I already have an account.
- **Lesson player** (guest's first lesson starts immediately after Get started).
- **Save your progress** prompt (after first lesson): Apple / Google / email code / Not now.
- **Sign-up questions**: first name (optional); "Are you 18 or over?" → `is_adult`.
- **Notification pre-prompt** (after first completed lesson only).
- **Log in**: Apple, Google, email 6-digit code. No passwords.
- **Home**: large streak tracker (hero) → current-module card with progress ring and
  Continue → the vertical path of lesson nodes → small XP total in the top bar.
- **Lesson complete**: XP, accuracy, streak animation, Continue.
- **Account**: name, sign-in method, reminder on/off + time, freezes, plan ("Free") with
  hidden Upgrade entry + Restore purchases, privacy/terms/support, log out, delete account.
- **Paywall** (built, hidden behind `paywall_enabled`): RevenueCat offerings, purchase,
  restore, terms/privacy.
- **Empty state** on Home when no content is published.
- **Dev-only**: `/dev/brand` brand-preview route (phase 1).

Every screen handles **loading / empty / error / offline** with friendly copy and retry.

---

## 3. Content schema (`packages/content-schema`, Zod)

```
Course → Unit/Module → Lesson → Exercise pool (+ selection rule)
```

- Lesson `selection`: MVP `{ mode: "fixed" }`; schema also allows
  `{ mode: "sample", count: n }` for a later session generator.
- Exercise variants (discriminated union on `type`): `info_card`, `multiple_choice`,
  `true_false`, `number_input`, `match_pairs`, `order_steps`, `calculator`.
- Every **scored** exercise requires an `explanation` (shown on a wrong answer).
- `number_input` carries author-set tolerance; `$`/`%` aware.
- `calculator` carries a formula string for the safe evaluator; always renders the
  "estimate to help you learn, not financial advice" disclaimer; not scored.
- Stable IDs: slug + short random suffix, so analytics/progress survive edits.
- Validation is the gate for CLI push, admin save, and the app's bundle download.

---

## 4. Data model (refined from prompt section 10)

Tables as in prompt section 10 — `profiles`, `courses`, `units`, `lessons`, `exercises`,
`content_reviews`, `content_releases`, `lesson_completions`, `xp_events`, `streaks`,
`exercise_attempts`, `subscriptions`, `app_config`, `content_reports`, `audit_log`,
`admin_roles` — with these refinements:

- **Server is source of truth** for completion/XP/streak via one Postgres function
  `complete_lesson(...)` called over Supabase RPC. The client is optimistic only.
- `xp_events` is append-only so XP rules can change later.
- `streaks` keyed by **local calendar date** using the user's stored IANA timezone.
- A separate `replay_streak` routine recomputes a user's streak from completions +
  freezes (used for recovery and, later, repairs).
- **RLS on every table.** Users read/write only their own rows. Content tables are
  client-readable only via published releases. Admin tables gated by `admin_roles`.
  SQL tests must prove this.
- `admin_profiles` (reviewer name + qualification string) added for review records.

*(Addendum adds: `token_events`, `chests`, `shop_items`, `user_items`, `streak_repairs`,
`user_balance`/`unit_freshness` views, RPCs `open_chest`/`buy_item`/`get_wallet`,
`content_reviews.valid_until`, `Unit.factsAsOf`, and `shop_enabled`/`RESEND_API_KEY`.)*

---

## 5. Gamification implementation

- **XP:** 10/lesson + 5 for 100% accuracy, written as `xp_events` rows.
- **Streak:** extends at most once per local day; miss resets to 0 unless a freeze exists.
- **Freezes:** earn 1 per 7 consecutive days, hold max 2; auto-used on a missed day;
  user told on next open.
- **Offline:** completions queue locally with device timestamp + timezone and sync when
  back online. Server rejects future dates and anything older than **48 h**.
  *(Addendum Q8 → 96 h, with 5 min future slack.)*
- **Reminders:** one daily local notification at the user's time, default **12:00**,
  skipped if a lesson's already done; copy rotates from `app_config.reminder_copy`.
  *(Addendum Q3 → random 8–10pm "Surprise me"; new copy set in addendum E.)*
- **Designed-for-but-not-built:** hearts, leaderboards, friends, badges — data model
  must allow them later without breaking migrations.
  *(Addendum section F replaces "badges" with Chests/Bolts/Shop as the collection feature.)*

---

## 6. Content pipeline

- **Path A (content-as-code):** `content/<course>/<unit>/<unit>.yaml`; CLI `content:new`,
  `content:validate`, `content:push --env staging|production` (push always creates
  **drafts**, never direct publish). `content/` ships empty. CI runs `content:validate`.
- **Path B (admin panel):** Next.js app, roles `author`/`reviewer`/`publisher`, form
  editing per exercise type, reordering, live validation, a phone-sized live preview
  (shared components; fallback to a pixel-faithful web preview if too complex — record
  the decision), export-to-YAML.
- **Workflow:** draft → in review → approved (records reviewer name/role/date/notes +
  approved content hash; later edits bump back to draft) → published (immutable versioned
  JSON bundle in Storage + `content_releases` row) → one-click rollback.
- **Delivery:** app checks latest release on launch + pull-to-refresh, downloads, validates
  with the shared schema, caches on device; on validation failure keep the previous bundle
  and report to Sentry. New lessons go live without an App Store update.

*(Addendum Q4: the DB is the working source of truth; YAML in via push-as-draft, out via
export/`content:pull`; a push is refused by hash if admin edited the unit since last pull.
Addendum C adds the freshness view, status pills and weekly publisher email — in phase 3.)*

---

## 7. Environments, infra and budget

- Three environments: `local` (Supabase CLI), `staging`, `production`, with separate
  Supabase projects, RevenueCat sandbox vs live, and EAS build profiles. CLI push and
  admin publish default to staging.
- Sentry (both apps, source maps), PostHog (events only, no PII).
- Nightly encrypted DB dump via a scheduled GitHub Action until on a paid plan; restore
  steps documented.
- Everything on free tiers until launch; any added cost is flagged (section 12).

---

## 8. Testing strategy

- Unit tests for **answer checking of every exercise type** (in `packages/shared`).
- Streak/freeze logic incl. timezone edge cases and offline sync.
- SQL tests for `complete_lesson` and **RLS** on every table.
- Maestro flows: guest → first lesson → save progress; log in → continue → streak extends;
  account deletion.
- Contrast is enforced by a Jest test over the tokens file (added per addendum D.4).

---

## 9. Build phases (mirror prompt section 17; stop after each)

1. **Foundations** — monorepo, tooling, CI, design tokens, 3 environments, migrations,
   RLS, Sentry, PostHog, EAS, nightly backup, docs skeleton. *(+ addendum: `/dev/brand`
   preview and contrast test.)* Done when CI is green and the welcome screen runs on the phone.
2. **Auth and account** — guest, Apple/Google/email-code, guest upgrade keeps data, the
   two sign-up questions, Account, log out, delete-account function. Done when the Maestro
   auth/deletion flows pass.
3. **Content system** — Zod schema, CLI, admin panel (roles/editing/preview/review/publish/
   rollback), release bundles. *(+ addendum: freshness view + weekly email.)* Done when a
   unit can go YAML → push → review → approve → publish → rollback, and bad content is rejected.
4. **Lesson engine** — all 7 exercise types, player, feedback sheet, wrong-answer retry,
   completion screen, bundle download/cache/validate. Done when every type has passing
   tests and a published unit is playable on the phone without an app update.
5. **Home, XP and streak** — Home layout, path, `complete_lesson`, freezes, offline queue,
   local reminders, empty state. *(+ addendum: reminders rewrite, section E.)* Done when
   streak tests (timezone + offline) pass and the empty state looks intentional.
6. **Monetisation foundations** — RevenueCat sandbox, entitlement hook, paywall, webhook
   mirror, remote config flags, `SponsorSlot` (adult + premium rules), ad adapter interface
   (no SDK). Done when flipping `paywall_enabled` shows/hides the paywall live and a sandbox
   purchase unlocks `premium`.
7. **Polish and store readiness** — accessibility, performance, animation/haptics, the
   section-15 checklist, privacy/terms/store drafts, README + AGENTS.md, a docs review that
   follows every runbook against staging. Done when TestFlight + Play internal builds are
   uploaded via EAS Submit and the checklist is ticked with evidence.

*(Addendum F.13 inserts **Phase 5b: Chests, Bolts & Shop** between phases 5 and 6.)*

---

## 10. Documentation plan

All docs from prompt section 13 (`docs/`, rendered at admin `/docs`), plain-English,
Year-10 reading level, with Mermaid diagrams for flows over three steps. A phase is not
done until its docs are written and match the code. `docs/decisions.md` records every
non-obvious decision. `AGENTS.md` at the repo root covers architecture, conventions and
"how to add a new exercise type".

---

## 11. Questions for the owner (prompt section 18, expanded to Q1–Q11)

These are the questions the addendum answers in its section A.

- **Q1 — Brand.** Colours/logo/font? If none, I'll propose options to preview in phase 1.
- **Q2 — Reviewer.** Who is the professional reviewer, and what qualification-string format?
- **Q3 — Reminders.** Default reminder time and the rotating copy?
- **Q4 — Source of truth.** Admin panel vs YAML in the repo — which wins on conflict?
- **Q5 — Where do I build?** OS/shell, and is GitHub the remote for CI + backups?
- **Q6 — Admin hosting.** Vercel tier now vs before launch (cost)?
- **Q7 — Devices and accounts.** What phone(s) and which paid accounts exist already?
- **Q8 — Offline window.** Is 48 h the right reject-older-than window, or longer?
- **Q9 — Content freshness.** Do units need an "as-of" date and review expiry?
- **Q10 — Replays and XP.** Does replaying a finished lesson earn XP again?
- **Q11 — App name.** Store listing name, and when to check availability?

---

## 12. Flags (I'm raising these, not silently deciding)

Per the prompt: flag anything that adds cost, or conflicts with an Apple/Google guideline
or with simplicity. *(Numbering inferred in this reconstruction; the addendum resolves
flags 3, 10 and 15 and keeps the rest.)*

1. **Expo Go won't run the native pieces.** Apple/Google sign-in, RevenueCat and
   notifications need a **development build** from phase 2 on; only phase 1 can be shown
   in Expo Go. *(Still applies.)*
2. **Sign in with Apple is mandatory** (guideline 4.8) once any third-party sign-in exists,
   and needs the Apple Developer Program. *(Still applies.)*
3. **Admin hosting cost.** Vercel's free tier is fine for building, but a custom domain /
   team use likely needs a paid tier before launch. *(Resolved by addendum Q6: Hobby now,
   Pro before launch.)*
4. **Sentry free-tier limits** (event volume / retention) may bite near launch. *(Still applies.)*
5. **PostHog free-tier limits** on events/retention as usage grows. *(Still applies.)*
6. **Supabase free tier has no managed backups** → hence the nightly GitHub Action dump;
   this is a stopgap, not real PITR. *(Still applies.)*
7. **Google Play closed-testing rule** (12 testers × 14 continuous days for new personal
   accounts) is a scheduling risk — testers must be recruited early. *(Still applies.)*
8. **RevenueCat / Paid Apps agreement** needs bank + tax details and App Store Connect
   products before sandbox purchases work. *(Still applies.)*
9. **Email one-time codes need a sending provider + domain** (small annual cost). *(Still applies.)*
10. **48 h offline window may be too tight** for site workers with poor signal across a
    long weekend. *(Resolved by addendum Q8: 96 h.)*
11. **Admin's shared phone-preview is non-trivial** — rendering app components inside
    Next.js may force the pixel-faithful fallback. *(Still applies.)*
12. **Maestro E2E on iOS needs a Mac or cloud device farm;** locally only Android E2E is
    practical on Windows. *(Still applies.)*
13. **"No `any`" strictness** will clash with a few untyped native libs; those need
    commented, contained exceptions. *(Still applies.)*
14. **Content bundle "under ~1 MB"** is hard once images are included; may need image
    hosting by URL rather than inlining. *(Still applies.)*
15. **Source-of-truth ambiguity** between admin edits and repo YAML risks silent
    overwrites. *(Resolved by addendum Q4: DB is working truth; push refused on hash conflict.)*
16. **"App Store quality from day one" vs free-tier everything** is a standing tension;
    some quality gates (backups, monitoring, E2E coverage) are partially constrained by
    the budget. *(Still applies.)*

---

## 13. What I need from you

Approve this plan (or amend it), and answer Q1–Q11. Then I build phase by phase, stopping
after each for your review, recording decisions in `docs/decisions.md`, and never presenting
unbuilt work as finished.
