# CLAUDE.md

Scaffold is a Duolingo-style mobile app that teaches money skills to NZ tradies and apprentices: GST, tax, ACC, pricing, cash flow and going solo. Lessons take 2–3 minutes and the app tracks XP and a daily streak.

## Source documents (read before any phase)

1. `SCAFFOLD_MVP_PROMPT.md`: the original brief
2. `SCAFFOLD_MVP_PLAN.md`: the build plan (approved, as amended by the addendum)
3. `SCAFFOLD_MVP_ADDENDUM.md`: the owner's decisions plus new scope (Chests, Bolts and Shop)

**Precedence: addendum → plan → prompt.** When they conflict, flag it rather than silently picking one.

`AGENTS.md` (written in phase 7) will hold the architecture and conventions. Once it exists, keep it and this file consistent.

## How to work (non-negotiable)

- **Work in phases** (prompt §17, plus Phase 5b from addendum F.13). After each phase, run every check listed for it, then stop and report: what you built, how to test it on the iPhone, and anything you were unsure about. Don't start the next phase until the owner says "go".
- **Never fake completeness.** No placeholder logic presented as finished, no hidden `TODO`s behind working-looking screens, no hard-coded success. If something isn't built, the UI must not pretend it is, and you must say so.
- **Simplicity beats cleverness.** Record every non-obvious decision in `docs/decisions.md`: what you decided, why, and the alternative you rejected.
- **Docs are part of "done".** Update the docs in the same commit as the code they describe. Write in plain English at about a Year 10 reading level and define jargon in `docs/glossary.md`.
- **Flag cost.** Everything stays on free tiers until launch. Call out any choice that adds a cost.
- **Ask before assuming** on brand, reviewer, copy, or any Apple or Google guideline conflict.

## Hard product rules

- **Education, never advice.** Never tell a user what to do with their money. Calculators show the disclaimer "This is an estimate to help you learn, not financial advice". Don't use the word "advice" anywhere else.
- **No AI-generated lesson content, images, illustrations or icons.** Signature art (flame, Bolt, chests, collectibles) comes from a human illustrator. Until it arrives, use plain placeholder tiles: a solid rounded brand-colour tile with the item's name in text.
- **Visual (addendum D):** Duolingo's interaction language (3D-press buttons, big radii, chunky cards) but never their assets. Utility icons come from Phosphor only, in Bold or Fill weights. No emoji in the UI, gradients, glassmorphism or mixed icon sets. Every style value comes from the design-tokens file. A Jest contrast test enforces WCAG AA. Text on orange or yellow is charcoal, never white.
- **Built for tradies:** tap targets ≥ 56 pt, body text ≥ 18 pt, one obvious main action per screen, playable one-handed, plain NZ English. Never convey meaning by colour alone.
- **Under-18s:** never see ads or sponsored content (`is_adult`). No alcohol references anywhere.
- **The server is the source of truth** for completions, XP, streaks, chests, Bolts and purchases (Postgres RPCs). The client is optimistic only.
- **Row Level Security on every table**, proven by SQL tests. Service-role keys never ship in the app. No personal data in PostHog or Sentry.
- **The `content/` folder ships empty** apart from its README. There are no demo modules, and test fixtures live in `tests/fixtures/`.

## Environment

- **Stack:** an npm workspaces monorepo. `apps/mobile` is Expo, React Native, Expo Router and strict TypeScript. `apps/admin` is Next.js on Vercel. Shared code lives in `packages/content-schema` (Zod) and `packages/shared`, alongside `supabase/`, `content/` and `docs/`.
- **Dev machine:** the owner develops on an **Apple Silicon Mac (zsh)**. This overrides the brief's and the addendum's "Windows/PowerShell" (decision logged in `docs/decisions.md`). README commands target macOS. Keep npm scripts cross-platform (Node scripts, no bash-only syntax) so Windows still works.
- **Builds:** iOS builds go through EAS Build in the cloud by default. Local Xcode builds and an iOS simulator become possible if Xcode is installed. The owner's test device is an iPhone.
- **Environments:** `local`, `staging` and `production`. Content push and admin publish default to staging.
- **Secrets:** only in `.env` (git-ignored), EAS secrets or Vercel env vars. Commit `.env.example`.
