# Put the test unit on staging (and take it off)

**What this is:** how to get the dummy **TEST UNIT** into the staging app, so you can try the lesson player on your iPhone before real lessons exist. Also how to remove it.
**Where it lives:** the unit is `tests/fixtures/content/staging-test-unit.json`. The script is `scripts/content/publish-test-unit.ts`.
**Who needs it:** the owner and developers.

## What the test unit is

- Three short lessons with dummy questions ("which one is the letter B?") covering all 10 card types. **No money teaching at all.**
- Titled **"TEST UNIT: not real content"** so nobody mistakes it for a real lesson.
- It lives in `tests/fixtures/`, never in `content/`, and it **must be removed before launch** (see the last section).

## How the script publishes it

It goes through the **real** pipeline, so it tests that too:

1. Two test bots log in, each with a password and an authenticator code, just like real admins:
   - `test-author-bot@scaffold.invalid` (author and publisher)
   - `test-reviewer-bot@scaffold.invalid` (reviewer, "Test bot: not a real reviewer")
2. The author bot saves the unit and sends it for review.
3. The reviewer bot approves it. The database still refuses self-approval.
4. The author bot marks it live and builds a release. The script checks the file passes the app's own checks, uploads it, downloads it back to make sure it arrived intact, then activates it.

The bots get a fresh random password and a fresh authenticator every run, so no bot login is stored anywhere. The script refuses to run against production.

## Steps: staging

1. **Get the staging keys.** Supabase → your project → **Project Settings → API Keys**. You need:
   - the **publishable** (anon) key, which starts `sb_publishable_`;
   - the **secret** key, which starts `sb_secret_` (on older projects it's called "service_role").
2. **Add them to the root `.env` file** in the scaffold folder, which git ignores. If the file doesn't exist, copy `.env.example` to `.env`. Fill in:
   ```
   SUPABASE_STAGING_URL=https://jiaqvlxkwwkobxjmtifn.supabase.co
   SUPABASE_STAGING_ANON_KEY=sb_publishable_…
   SUPABASE_STAGING_SERVICE_ROLE_KEY=sb_secret_…
   ```
   **Never** paste the secret key into the app, a chat, or anywhere that gets committed.
3. **Run:**
   ```
   npm run content:test-unit -- --target staging
   ```
   It prints each step and ends with "Activated release N".
4. **Optional check:** `npm run content:check-download -- --target staging` runs the app's real download code against staging, using only the public key, and prints what a phone would get.
5. **On your iPhone:** fully close Scaffold and reopen it. The Learn tab shows the test unit. If it doesn't, close and reopen once more.

## Steps: local (developers)

With the local database running (`npm run db:start`):

```
npm run content:test-unit -- --target local
npm run content:check-download
```

The second command runs the app's real download code against your local database. It should print `"firstOpen": "updated"` and `"secondOpen": "up_to_date"`.

## Taking it off (before launch)

```
npm run content:test-unit -- --target staging --remove
```

This takes the unit out of the app and publishes a new release without it. Phones drop it the next time they open. Old releases that contain it are kept, because releases can never be deleted. That's fine, because the app only ever uses the current one.
