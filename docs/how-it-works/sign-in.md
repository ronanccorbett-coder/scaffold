# Sign-up and log-in

**What this is:** how people create an account and sign in, and where their session is kept.
**Where it lives:** the app's **Log in** screen. Accounts are in Supabase → **Authentication** → **Users**. Code is in `apps/mobile/src/auth/` and `src/app/login.tsx`.
**Who needs it:** support (when someone can't log in) and developers.

## What works today

- **Continue with Google.** The first time creates the account; after that it logs in.
- After a first sign-in, two quick questions: first name (optional), then "Are you 18 or over?".
- **Account** screen: shows how you signed in, with **Log out**. Open it from the settings button on **Learn**, or **Me → Settings and account** when the shop is on.

**Not built yet** (still to come in phase 2): guest mode ("Get started"), Sign in with Apple, email codes, "Save your progress" after the first lesson, name editing, and Delete account. Sign in with Apple **must** be added before any App Store build (Apple rule 4.8).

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
3. **Supabase** → Authentication → URL Configuration → **Redirect URLs**: add `exp://**` (Expo Go, staging only) and `scaffold://**` (real app builds). Set **Site URL** to `scaffold://`.
   - Expo Go also needs `apps/mobile/.env.local` with your Mac's network name, because Supabase refuses return addresses with a raw IP. See [Google sign-in hangs in Expo Go](../troubleshooting/google-sign-in-expo-go.md).
4. The app needs `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_ANON_KEY` (Supabase → Project Settings → API).
