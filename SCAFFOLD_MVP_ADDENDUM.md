# Scaffold MVP — Addendum: Decisions & New Scope

> **For Claude Code.** Three files sit together at the repo root. Read them in this order:
> 1. `SCAFFOLD_MVP_PROMPT.md`: the original brief
> 2. `SCAFFOLD_MVP_PLAN.md`: the build plan
> 3. **this file**: the owner's answers to the plan's questions, plus new scope
>
> **Where they disagree, this file wins, then the plan, then the prompt.**
>
> The plan is **approved** with the changes below. Before writing code:
> - Reply with a one-page summary of how this addendum changes the plan. Cover new tables, new screens, the new phase, and anything here you think conflicts with the prompt.
> - Then wait for "go".
>
> After that, follow the prompt's "How to work" rules exactly: phases, stopping after each one, `docs/decisions.md`, and never faking completeness.
>
> Copy every decision in section A into `docs/decisions.md` during phase 1.

---

## A. Answers to the plan's questions

| # | Question | Decision |
|---|---|---|
| Q1 | Brand | No existing brand. In phase 1, build the **3 options in section D** as a switchable token preview screen (dev-only route `/dev/brand`). The owner picks one; delete the losers before phase 2. |
| Q2 | Reviewer | A **Chartered Accountant**. Qualification string format: `Chartered Accountant (CA ANZ)`. They'll supply the content groundwork in 1–2 weeks and module writing starts then, so the content system (phase 3) must be ready around then. Approved review records use `reviewer_role = "Chartered Accountant (CA ANZ)"`, auto-filled from `admin_profiles`. |
| Q3 | Reminders | **Random time between 20:00 and 21:59 local, a different time each day.** This is the default, labelled "Surprise me (8–10pm)". The user can switch to "Set a time" with a time picker. The copy rules are in section E. This replaces the 12:00 default in the prompt. |
| Q4 | Source of truth | **Database is the working truth.** YAML comes in through `content:push` (always as drafts) and goes out through admin export or `content:pull`. If someone pushes a unit that was edited in admin since their last pull, refuse the push by hash with a clear message. |
| Q5 | Where to build | **Claude Code builds locally on the owner's Windows PC and pushes to a GitHub repo.** GitHub Actions runs CI and the backup job. Every README command must work in PowerShell. |
| Q6 | Admin hosting | **Vercel Hobby for now; switch to Vercel Pro (US$20/mo) before public launch.** Add "Upgrade Vercel to Pro" to the launch checklist in `docs/guides/release-a-new-app-version.md` and to `docs/store-listing.md`. Record it in decisions.md. |
| Q7 | Devices & accounts | The owner has an **iPhone** and **nothing is paid for yet**, though there's budget. See section B. |
| Q8 | Offline sync window | **96 hours** instead of 48. Still reject future timestamps (allow 5 minutes of clock slack). |
| Q9 | Content freshness | **Yes.** Every unit has a required `factsAsOf` date. Every approved review has `valid_until` = approval date + 12 months. See section C. |
| Q10 | Replays earn XP? | **No.** Replaying a finished lesson earns **0 XP**. It still counts toward the day's streak, and its attempts are still recorded. It does **not** count toward "lessons completed" chest milestones (only first completions do). |
| Q11 | App name | **"Scaffold"** for now. The store listing name is a placeholder; check availability when the App Store Connect record is created (phase 7). |

Theme reminder from the owner: **keep everything NZ-tradie themed so the audience likes it.** That means copy, item names, chest names, empty states and error messages. Use plain NZ English and real site language, never cringe or try-hard. Every line must still pass "nothing is ever hard to understand".

---

## B. Accounts, devices and costs (tell the owner at the right time)

1. **Apple Developer Program (US$99/yr).**
   - Tell the owner in phase 1 to enrol now as an **individual**. Approval can take a day or two.
   - The iPhone needs a development build from phase 2 onwards: Apple/Google sign-in, RevenueCat and notifications don't work in Expo Go.
   - Phase 1 can be shown in **Expo Go** on the iPhone, if Expo Go supports the chosen SDK; otherwise use a development build.
   - The README must explain registering the iPhone with `eas device:create`.
2. **Google Play Console (US$25 one-off), personal account.**
   - The 12-testers × 14-days closed-test rule applies.
   - In **phase 1**, remind the owner to start recruiting 15–20 testers (Gmail accounts).
   - Start the closed track at the end of phase 4.
3. **RevenueCat sandbox on iOS** needs App Store Connect products and the **Paid Apps agreement** (bank and tax details) signed. Flag this at the start of phase 6.
4. **Domain** (about NZ$25–40/yr) and **Resend** (free tier) for email codes. Needed in phase 2.
5. **Collectible and chest artwork** must come from a human illustrator (section F.7). This is a new cost. Flag it in phase 1 so the owner can commission it early. Rough guide: NZ$300–1,500 for the first set, depending on the artist.

---

## C. Content freshness (Q9)

- **Schema.** `Unit.factsAsOf: ISO date`, required. Validation fails without it.
- **DB.** `content_reviews.valid_until` (date) is set to `reviewed_at + 12 months` on approval.
- **View `unit_freshness`.** Gives each unit a status of `ok`, `due_soon` (within 60 days of `valid_until`) or `expired`.
- **Admin.**
  - The `/units` list shows a status pill: amber "Review due in N days", red "Review expired".
  - The pills use text as well as colour.
  - The admin home page has a banner listing due and expired units, each with a **Send for review** button.
  - Re-review uses the normal draft → in review → approved flow. A re-approval with no content change is allowed: same hash, new review row, new `valid_until`.
- **Weekly email** to everyone with the `publisher` role, listing due and expired units.
  - Runs as a scheduled Edge Function via `pg_cron` + `pg_net`, sending through Resend (free).
  - It sends nothing if nothing is due.
- **Expired units stay live in the app.** Pulling them would break learners' paths. They stay flagged red until re-approved. Record this decision.
- **Docs.**
  - `docs/guides/re-review-an-expiring-module.md`
  - add freshness to the content pipeline how-it-works doc
  - add the `factsAsOf` rules to `content-style-guide.md`. Every rate (GST %, ACC levy, tax brackets, provisional tax thresholds) must be correct as at `factsAsOf`, and lessons should say "as at [month year]" where a number can change.

---

## D. Visual direction (overrides prompt section 4.9 where they differ)

### D.1 The owner's rule
> "Nothing that looks AI generated — no weird little icons or anything whatsoever. Follow Duolingo's vector / interactive 3D rounded buttons and UI for now."

So:
- **Copy Duolingo's interaction design language:**
  - flat vector UI
  - chunky **3D-press buttons** (a solid face plus a darker bottom "lip", about 4 pt, which collapses when pressed)
  - big radii (16–20)
  - cards with a 2 pt border and a thicker bottom border
  - bold rounded type
  - generous spacing
  - bouncy but fast feedback
- **Still don't copy their assets.** Use our own colours, fonts, illustrations and sounds. Same structure, our own skin. This is a legal line as well as a brand one.

### D.2 Banned (treat as bugs in review)
- Emoji used as UI icons or decoration in the app UI.
- Mixing icon sets, or random "sparkle ✨ / magic / robot" style icons.
- Gradient blobs, glassmorphism, neon glows, generic 3D clay renders, stock illustration packs.
- **Any AI-generated image, illustration or icon.**
- Default Expo or React Native placeholder icons or splash screens left in a build.
- Tiny, thin or fiddly icons. Icons are chunky and paired with a text label wherever space allows.

### D.3 Allowed
- **One** icon set for utility icons (close, back, settings, chevrons, lock, check, cross): **Phosphor Icons**, *Bold* and *Fill* weights only. Put the icon size tokens in the design tokens file.
- **Signature graphics** (streak flame, Bolt token, chests, collectibles, empty-state art) come from the human illustrator.
- Until the art arrives, these render as a **plain, honest placeholder tile**: a solid rounded tile in the brand colour with the item's name in text. Never generate stand-in art.
- Shapes Claude Code builds from code are fine when they're geometric and part of the layout: progress rings, path nodes, the 7-day tick row, the streak counter as a plain number.

### D.4 Three brand options to preview in phase 1
All fonts are free (Google Fonts, OFL), loaded with `expo-font`. Body text is at least 18 pt everywhere.

| | A — "Hi-Vis Orange" | B — "Site Yellow" | C — "Workwear Navy" |
|---|---|---|---|
| Feel | Safety-gear energetic | Bold, sunny, high-contrast | Grounded, trustworthy, a bit more premium |
| Primary button face / lip | `#FF7A1A` / `#C85A06` | `#FFC81A` / `#D19D00` | `#FF7A1A` / `#C85A06` |
| Text on primary | `#1B1F24` (charcoal) | `#1B1F24` | `#1B1F24` |
| Light base / surface | `#FFFFFF` / `#F4F4F2` | `#FFFFFF` / `#F6F5EF` | `#F5F7FA` / `#FFFFFF` |
| Dark base / surface | `#15181C` / `#22272E` | `#15181C` / `#22272E` | `#0F1B2D` / `#1A2A42` |
| Headline font | Rubik ExtraBold | Nunito Black | Lexend ExtraBold |
| Body font | Rubik Medium | Nunito Bold | Lexend Medium |

Shared across all three options:
- Correct: `#1E9E57` plus a check icon plus "Nice one!". Incorrect: `#D93A3A` plus a cross icon plus "Not quite". These are deliberately not Duolingo's green and red, and the feedback is never colour alone.
- Locked or disabled: a neutral grey plus a lock icon.

**Contrast must be enforced by a test.** Add a Jest test that reads the tokens file and checks every declared text/background pair:
- ≥ 4.5:1 for body text
- ≥ 3:1 for large/bold text and button labels

CI fails if a pair drops below. Text on orange or yellow buttons is **charcoal, never white**, which is better in sunlight.

The `/dev/brand` preview renders, for each option, in light and dark mode: Home with the streak hero, a multiple-choice exercise, the feedback sheet in both states, the lesson-complete screen and a shop card.

---

## E. Reminders (Q3)

### E.1 Behaviour
- **Default mode, "Surprise me (8–10pm)".**
  - For each of the next 7 days, pick a random minute between 20:00 and 21:59 in the user's local time.
  - Schedule one local notification per day.
  - Re-roll and re-schedule on every app open and every lesson completion.
- **Fixed mode.** The user picks a time; the same 7-day scheduling applies.
- **Skip today** if a lesson has already been completed today (cancel today's notification on completion).
- **Copy is chosen when the notification is scheduled**, from the user's current state:
  - `streak_active` (streak ≥ 3 and today not done)
  - `freeze_saved` (a freeze was used since the last app open)
  - `comeback` (streak is 0 and they've had one before)
  - otherwise `general`
- Pick at random within the category, and don't repeat the same line on consecutive days. Store the last-used line ID on the device.
- `{name}` is the first name. Lines that use it have a no-name fallback, so a blank name never shows.
- `{streak}` is the current streak count.
- Copy lives in `app_config.reminder_copy` as structured JSON, so it can be changed without an app update. Ship these defaults in the seed and migration.
- Notification rules: title ≤ 40 characters, body ≤ 90. No emoji (section D.2). No alcohol references, because the audience includes 16–17-year-olds. Never shame or threaten. Never claim things that aren't true (for example "other apprentices did theirs").
- The account screen copy: "Reminders: Surprise me (8–10pm)" / "Set a time" / Off.

### E.2 Default copy (the owner can edit later)

```json
{
  "general": [
    { "id": "g01", "title": "Oi, {name}.", "title_no_name": "Oi.", "body": "Your lesson's been waiting longer than a tradie quote." },
    { "id": "g02", "title": "3 minutes. That's it.", "body": "Shorter than the ad break. Go on." },
    { "id": "g03", "title": "Yeah nah… yeah?", "body": "Yeah. Quick lesson, then back to the couch." },
    { "id": "g04", "title": "Tea sorted? Lesson time.", "body": "3 minutes. Less time than doing the dishes." },
    { "id": "g05", "title": "\"This won't take long\"", "body": "Famous last words on site. This time it's true — 3 minutes." },
    { "id": "g06", "title": "The tax man never sleeps", "body": "You should though. One quick lesson first." },
    { "id": "g07", "title": "Measure twice, learn once", "body": "Tonight's lesson is ready when you are." },
    { "id": "g08", "title": "No ladder required", "body": "Just your thumb and 3 minutes." },
    { "id": "g09", "title": "Knocked off for the day?", "body": "Your money skills haven't. Quick lesson?" },
    { "id": "g10", "title": "GST won't learn itself", "body": "Well, it might. But you won't. 3 minutes." },
    { "id": "g11", "title": "Your future self called", "body": "They said cheers in advance. Quick lesson?" },
    { "id": "g12", "title": "Scaffolds go up one level at a time", "body": "So do money skills. Tonight's level is ready." },
    { "id": "g13", "title": "Hard yakka, tiny dose", "body": "One lesson and you're done for the night." },
    { "id": "g14", "title": "Phone's already in your hand", "body": "Might as well make it count. 3 minutes." }
  ],
  "streak_active": [
    { "id": "s01", "title": "Your {streak}-day streak called", "body": "It's feeling a bit neglected. Give it a hand?" },
    { "id": "s02", "title": "Don't leave your streak out in the rain", "body": "It's not treated timber. Quick lesson?" },
    { "id": "s03", "title": "{streak} days of solid framing", "body": "Add another stud tonight." },
    { "id": "s04", "title": "Your streak isn't load-bearing yet", "body": "One more lesson and it's a day stronger." },
    { "id": "s05", "title": "Streak inspection tonight", "body": "Currently passing. Keep it that way — 3 minutes." },
    { "id": "s06", "title": "Invoice due: 1 lesson", "body": "Pay before midnight to keep your {streak}-day streak." },
    { "id": "s07", "title": "She'll be right?", "body": "Only if you do a lesson. {streak} days on the line." }
  ],
  "comeback": [
    { "id": "c01", "title": "Streak's gone. You're not.", "body": "Day one's the hardest. Start a new one tonight." },
    { "id": "c02", "title": "Every job starts with one nail", "body": "Start a fresh streak in 3 minutes." },
    { "id": "c03", "title": "We kept your spot warm", "body": "Your next lesson's right where you left it." }
  ],
  "freeze_saved": [
    { "id": "f01", "title": "Your streak freeze pulled a shift", "body": "Don't make it work overtime. Lesson tonight?" },
    { "id": "f02", "title": "Close call", "body": "A freeze saved your {streak}-day streak. Back on the tools?" }
  ]
}
```

These defaults are UI copy, not lesson content, so the "no AI-generated lesson content" rule doesn't cover them. Note in `docs/how-it-works/reminders.md` that the owner approved them.

---

## F. NEW SCOPE: Chests, Bolts and the Shop

The owner added this after the original brief. It **replaces "badges" as the MVP's collection feature**. Hearts, leaderboards, friends, badges and social stay out of scope.

### F.1 The idea in one line
Hitting milestones earns **chests**. Opening a chest gives a random amount of **Bolts** (the in-app token). Bolts are spent in the **Shop** on streak protection and tradie-themed **collectibles**, shown off in **Your Ute**.

### F.2 Naming
- **Bolts** is the token name, with a gold hex-bolt art asset.
  - Not "dollars" or "coins". This is a money-education app and the token must never feel like real money.
  - The shop must never show a real-currency equivalent.
- **Chest tiers**, from small to large:
  - **Lunchbox**
  - **Toolbox**
  - **Gang Box** (the big lockable jobsite box)
- **Your Ute** is where owned collectibles are displayed. The owner may rename it; keep the name in one i18n key.

### F.3 Earning chests (milestones)
Milestones are **config-driven**, in `app_config.chest_milestones`, so they can be tuned without an update. Defaults:

| Milestone | Chest |
|---|---|
| First lesson ever completed | Lunchbox |
| Every 5th **first-time** lesson completion (5, 10, 15 …) | Lunchbox |
| Every unit completed (all its lessons done at least once) | Toolbox |
| Streak reaches 3, 7, 14 | Lunchbox, Toolbox, Toolbox |
| Streak reaches 30, then every further 30 days | Gang Box |
| Streak reaches 100, 365 | Gang Box |
| Perfect lesson (100% first-try accuracy) — at most once per local day | Lunchbox |

Rules:
- The server awards chests inside `complete_lesson` (and inside the streak replay for streak milestones). **The client never decides.**
- Each milestone has a unique `milestone_key` per user, e.g. `streak:30`, `lessons:10`, `unit:gst-basics-a1b2`, `perfect:2026-12-02`. A unique constraint makes double-awarding impossible, even with offline re-syncs or guest merges.
- Losing and rebuilding a streak **does not** re-award streak chests already earned at the same threshold. Keys are per threshold, for the account's lifetime. Record this decision.
- Replays (Q10) count for the streak but not for lesson-count or unit milestones.

### F.4 Opening chests
- Chests are earned unopened. The lesson-complete screen shows "You earned a Toolbox!" with an **Open** button (the main action), plus Continue.
- Unopened chests also appear as a banner on Home ("2 chests to open").
- `open_chest(chest_id)` RPC:
  - Rolls the amount **server-side** (uniform random integer within the tier's range).
  - Writes a `token_events` row and stamps `opened_at`.
  - Is idempotent: opening an already-opened chest returns the original result.
- Default ranges, in `app_config.chest_tiers`:
  - Lunchbox 10–25 Bolts
  - Toolbox 30–60 Bolts
  - Gang Box 80–150 Bolts
- **Chests contain only Bolts.** No items, no rarity tiers. Every chest shows its range before opening ("Contains 30–60 Bolts"). This keeps it simple and honest, and clearly not gambling.
- Opening needs a connection. Offline, the button reads "Connect to open" and the chest waits.
- Animation: the chest shakes, the lid pops, Bolts count up, with a haptic. Under Reduce Motion it's a simple fade and the number appears.

### F.5 The Shop
A **new screen**. The catalogue lives in a `shop_items` table, readable by clients, editable only by `publisher` (Supabase Table Editor in the MVP, with a guide). Art keys point to a public Storage bucket `shop-art/`, cached on the device, so new items need no app update.

**Utility items** (count toward caps):

| Item | Price | Rule |
|---|---|---|
| Streak Freeze | 60 Bolts | Same freeze as earned ones. Holding cap stays **2** total, earned plus bought. Button disabled with "You've got the max (2)" when full. |
| Streak Repair | 150 Bolts | Available only within **48 h after a streak was lost**. Restores it by marking the missed day(s) as repaired. Implemented as `streak_repairs(user_id, local_date)` rows that `replay_streak` treats as active days. Shown only when eligible. |

**Collectibles** (cosmetic; own one of each; generic, no brand names or logos):

| Item | Price |
|---|---|
| Mince & Cheese Pie | 40 |
| Jandals | 60 |
| Hi-Vis Vest | 80 |
| Steel Caps | 120 |
| Tool Belt | 150 |
| Jobsite Radio | 200 |
| Chilly Bin | 220 |
| Driver Set | 250 |
| Laser Level | 300 |
| Six-Pack of Fizzy *(see note)* | 120 |
| Fishing Rod | 350 |
| Site Dog (huntaway) | 500 |
| Roof Rack | 500 |
| Trailer | 700 |
| Dirt Bike | 900 |
| Jetski | 1,500 |
| Golden Hammer | 2,000 |

- **Note on "6 pack":** the owner asked for a six-pack. Because users can be 16–17, ship it as **cans of fizzy**, not beer. An alcohol collectible would also affect the store age rating. Record this decision and tell the owner in the phase summary. They can change it later.
- Prices and items are seed data in `shop_items`. The art keys stay `null` until the illustrator delivers. Items with no art show the honest placeholder tile from section D.3.

**Purchases:**
- `buy_item(item_id)` RPC checks the balance, caps and ownership, then writes a negative `token_events` row plus a `user_items` row, all in one transaction.
- Balance can never go negative (enforced in the function, plus a check in tests).
- The confirm sheet reads "Buy Jetski for 1,500 Bolts?" with **Buy** and Cancel. On success: haptic, and the item appears in Your Ute.
- Not enough Bolts: the Buy button is disabled and reads "Need 320 more Bolts".

**Money rules:**
- **Bolts can't be bought with real money in the MVP**, and chests can't be bought at all.
- Write in `docs/decisions.md` and `docs/store-listing.md`: if Bolts are ever sold via in-app purchase, Apple guideline 3.1.1 and Google's policy require showing the odds of any randomised reward **before purchase**. The existing range display already covers this; keep it.
- Premium's "unlimited streak freezes" (remote config) is still just a placeholder and doesn't change these rules yet.

### F.6 Economy sanity check (document in the how-it-works doc)
A user doing 1 lesson a day with a growing streak earns roughly 250–350 Bolts in their first month:
- about 6 Lunchboxes from lesson milestones
- 1–2 Toolboxes from unit completions
- the streak chests
- some perfect-lesson Lunchboxes

So a freeze is affordable in week one, mid-range collectibles take a few weeks, and the Jetski and Golden Hammer are long-term goals. All the numbers are config, so they can be tuned after launch with PostHog data.

### F.7 Artwork
Everything in F needs illustrated art: the chests (closed and open), the Bolt, all collectibles, the freeze and repair items, and the Your Ute scene.

- It **must come from a human illustrator**, in one flat-vector style matching the chosen brand (section D).
- Claude Code builds all of it with the placeholder tiles and must **not** draw, generate or source substitute art.
- Add `docs/guides/add-shop-art.md`: file format (SVG preferred, otherwise PNG @3x), sizes, naming, upload path in Storage, and how to set `art_key`.
- New flag `shop_enabled` (default **false** in production, **true** in staging and local). Turn it on in production once the art exists. While it's off, chests still drop and open and Bolts still accumulate; only the Shop and Your Ute entry points are hidden. Say this plainly in the phase summary, per "never fake completeness".

### F.8 Data model additions
| Table / function | Columns / purpose |
|---|---|
| `token_events` | id, user_id, amount (±int), reason (`chest`/`purchase`/`refund`/`admin_adjust`), source_id, created_at — append-only ledger; balance = sum |
| `chests` | id, user_id, tier, milestone_key (unique per user), earned_at, opened_at, bolts_awarded |
| `shop_items` | id (slug), kind (`utility`/`collectible`), name, description, price, art_key, cap (nullable), active, position |
| `user_items` | user_id, item_id, quantity, first_acquired_at — collectibles quantity ≤ 1 |
| `streak_repairs` | user_id, local_date, created_at |
| `user_balance` (view) | user_id, bolts |
| RPCs | `open_chest`, `buy_item`, `get_wallet` (balance + unopened chests + owned items) |

- RLS: users read only their own rows. All writes go **only through RPCs**. `shop_items` is readable by all and writable by publishers.
- `merge_guest_into` must move chests, token events, items and repairs, then re-check milestone uniqueness by **skipping duplicates** rather than failing.
- Account deletion removes all of these.

### F.9 Screens: navigation change
There are now three destinations, so **add a bottom tab bar**. This overrides the plan's "no tab bar".
- **Learn** (Home)
- **Shop**
- **Me** (Your Ute collection on top, then a settings row that opens the existing Account screen)

Details:
- The top bar on Learn shows the Bolts balance next to XP. Tapping Bolts goes to the Shop.
- Tab bar: large targets (at least 56 pt tall), icon **and** label, and the active tab is shown by more than colour (filled icon plus bold label).
- The Shop and Your Ute tabs are hidden when `shop_enabled` is false. With only one tab left, hide the tab bar entirely and keep the settings icon on Learn.

New routes: `/(tabs)/learn`, `/(tabs)/shop`, `/(tabs)/me`, `/chest/[id]` (opening sheet), `/shop/[itemId]` (confirm sheet), `/me/ute`.

### F.10 Analytics events (add to the event list)
`chest_earned` (tier, milestone_type), `chest_opened` (tier, bolts), `shop_viewed`, `item_purchased` (item_id, price), `freeze_purchased`, `streak_repaired`, `purchase_blocked_insufficient` (item_id, shortfall). No personal data.

### F.11 Tests (required)
- Milestone keys award once only, across replays, offline re-sync, out-of-order sync and guest merge.
- Replays don't trigger lesson or unit milestones.
- `open_chest` is idempotent and amounts stay within range (property test over many rolls).
- `buy_item`: insufficient funds, freeze cap of 2 across earned and bought, a collectible can't be bought twice, concurrent double-tap.
- Streak Repair only inside its 48 h window, and replay honours repaired dates.
- RLS: no direct inserts into `token_events`, `chests` or `user_items` from clients.
- Maestro (Android): finish a lesson → open a chest → buy a freeze (staging data, `shop_enabled` on).

### F.12 Docs (part of "done")
- `docs/how-it-works/chests-bolts-shop.md`: Mermaid diagram of milestone → chest → open → Bolts → buy, plus worked examples.
- Guides:
  - `add-or-change-a-shop-item.md`
  - `change-chest-rewards-or-milestones.md`
  - `add-shop-art.md`
  - `turn-the-shop-on-or-off.md`
- Troubleshooting:
  - "A user's Bolts balance is wrong"
  - "A chest won't open"
  - "A purchase took Bolts but no item appeared"

  Each follows Symptom → Likely causes → How to check (Supabase click path: `token_events` filtered by user) → How to fix (`admin_adjust` ledger entry, never edit rows) → When to call a developer.
- Glossary: Bolts, chest, milestone key, ledger, idempotent.

### F.13 Where it goes in the phases
Insert a new **Phase 5b: Chests, Bolts & Shop** between phase 5 (Home, XP, streak) and phase 6 (Monetisation). Done when:
- all F.11 tests pass
- on the owner's iPhone, in staging, finishing lessons drops chests, chests open with the animation, and a freeze and a collectible can be bought
- `shop_enabled` hides and shows the Shop live
- the F.12 docs are written

---

## G. Other small changes to the plan
- **Freshness view** and the **weekly email** (section C) belong in phase 3.
- The **reminders** rewrite (section E) belongs in phase 5.
- The **brand preview** (section D.4) and the **contrast test** belong in phase 1.
- `.env.example` gains `RESEND_API_KEY`. Edge Function secrets are documented in `docs/how-it-works/overview.md`.
- `docs/content-style-guide.md` must include: the NZ tradie voice (examples of good and cringe copy), the `factsAsOf` rule, and "no alcohol references; the audience includes 16–17-year-olds".
- Everything else in `SCAFFOLD_MVP_PLAN.md` stands. Flags 1, 2, 7, 8, 9, 11–14 and 16 still apply. Flag 3 is resolved by Q6, flag 10 by Q8, flag 15 by Q4.
