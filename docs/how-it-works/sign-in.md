# Sign-up and log-in

**What this is:** how people create an account and sign in, and where their session is kept.
**Where it lives:** the app's **Log in** screen. Accounts are in Supabase → **Authentication** → **Users**. Code is in `apps/mobile/src/auth/` and `src/app/login.tsx`.
**Who needs it:** support (when someone can't log in) and developers.

## What works today

- **Get started (guest).** Creates an account straight away with no sign-up form. It's a real account on the server, so XP and the streak are saved, but it lives only on this phone. In Supabase → Authentication → Users, guests show as **Anonymous**.
- **Continue with Google.** The first time creates the account; after that it logs in.
- After either, two quick questions: first name (optional), then "Are you 18 or over?".
- **Account** screen (settings button on **Learn**, or **Me → Settings and account** when the shop is on):
  - **Guests:** **Save with Google** adds Google to the guest account. It's the same account, so XP and the streak carry on.
  - **Signed in:** how you signed in, and **Log out**. Guests don't get Log out, because a guest who logs out can never get back in.
  - **Name:** tap to change it.
  - **Delete account:** asks first, then permanently deletes the account and everything in it (profile, streak, XP).

**Not built yet:**

- **Sign in with Apple and email codes.** The owner chose Google only for now. Sign in with Apple **must** be added before any App Store build (Apple rule 4.8).
- **The "Save your progress" prompt after the first lesson.** It arrives with lessons in phase 4. Until then, guests save from Account.

## Saving a guest's progress to a Google account that's already used

If that Google account already has a Scaffold account, Google can't be added to the guest. The app says: "That Google account already has a Scaffold account. To use it, delete this guest account, then log in with Google." The two accounts aren't merged (see `docs/decisions.md`).

## Deleting an account

The app calls the database function `delete_my_account`. It deletes the user's login, and everything they own goes with it automatically. To delete someone by hand (for a Privacy Act request): Supabase → Authentication → Users → find them → **Delete user**. The result is the same.

## How Google sign-in works

```mermaid
sequenceDiagram
  participant App
  participant Supabase
  participant Google
  App->>Supabase: "Start Google sign-in"
  Supabase-->>App: Google sign-in page address
  App->>Google: Opens the page in a secure pop-up
  Google-->>App: Back to the app with a one-time code
  App->>Supabase: Swap the code for a session
  Supabase-->>App: Session (kept in the phone's keychain)
```

- The session stays saved, so people stay logged in between app opens.
- **Log out** only signs out this phone, and works even with no signal.
- A **profile** row is created automatically for every new account (Supabase → Table Editor → `profiles`).

## Setup (one-time, per environment)

1. **Google Cloud** → APIs & Services → Credentials → an OAuth client of type **Web application**. Its redirect URI is `https://<project-id>.supabase.co/auth/v1/callback`.
2. **Supabase** → Authentication → Sign In / Providers → **Google**: on, with that client ID and secret.
3. **Supabase** → Authentication → Sign In / Providers → **User Signups**: turn on **Allow anonymous sign-ins** (guests) and **Allow manual linking** (guests saving with Google).
4. **Supabase** → Authentication → URL Configuration → **Redirect URLs**: add `exp://**` (Expo Go, staging only) and `scaffold://**` (real app builds). Set **Site URL** to `scaffold://`.
   - Expo Go also needs `apps/mobile/.env.local` with your Mac's network name, because Supabase refuses return addresses with a raw IP. See [Google sign-in hangs in Expo Go](../troubleshooting/google-sign-in-expo-go.md).
5. The app needs `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_ANON_KEY` (Supabase → Project Settings → API).
