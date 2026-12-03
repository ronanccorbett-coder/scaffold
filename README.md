# Scaffold

Money skills for the trades. 3 minutes a day.

Scaffold is a phone app that teaches NZ tradies and apprentices GST, tax, ACC, pricing and cash flow in short Duolingo-style lessons. This repo holds the phone app, the admin panel, the database and all the docs.

- **New here?** Read [docs/README.md](docs/README.md), then [how it works](docs/how-it-works/overview.md).
- **Something broken?** Go to [docs/troubleshooting](docs/troubleshooting/).
- **Why is it built like this?** See [docs/decisions.md](docs/decisions.md).

## Run it on your iPhone (about 15 minutes, on a Mac)

### 1. One-time setup

1. **Install Node.js 24.** In Terminal:
   ```sh
   brew install node@24
   ```
   Check it worked with `node --version`, which should print `v24…`.
2. **Install Expo Go** on your iPhone from the App Store.
3. **Install Docker Desktop** (only needed to run the database locally): https://www.docker.com/products/docker-desktop/. Open it once so it's running.

### 2. Get the code and install

```sh
git clone https://github.com/ronanccorbett-coder/scaffold.git
cd scaffold
npm install
```

### 3. Start the app

```sh
npm run mobile
```

A QR code appears. Open the iPhone **Camera**, point it at the QR code and tap the banner. The app opens in Expo Go.

Your Mac and iPhone must be on the same Wi-Fi. If it won't connect, stop the command with `Ctrl+C` and run `npm run mobile -- --tunnel`.

You should see the **Scaffold** welcome screen. In development there's also a **Developer: brand preview** link for comparing the three brand options.

### 4. Run the local database (optional for now)

```sh
npm run db:start    # starts Supabase in Docker; prints local URLs and keys
npm run db:test     # runs the database security tests
npm run db:stop
```

Put the printed `API URL` and `anon key` in `apps/mobile/.env` (copy `apps/mobile/.env.example` first).

## Everyday commands

| Command            | What it does                                                    |
| ------------------ | --------------------------------------------------------------- |
| `npm run dev`      | Start the phone app                                             |
| `npm run admin`    | Start the admin panel at http://localhost:3000                  |
| `npm run check`    | Run everything CI runs: typecheck, lint, format check and tests |
| `npm run format`   | Fix code formatting                                             |
| `npm run db:reset` | Rebuild the local database from the migrations and seed         |

## Development builds (from phase 2)

Sign in with Apple/Google, purchases and notifications don't work in Expo Go. From phase 2 you'll install a **development build** instead:

1. `npx eas-cli@latest login` (free Expo account).
2. Register your iPhone: `npx eas-cli@latest device:create`, then follow the link on the phone.
3. `npx eas-cli@latest build --profile development --platform ios`, then install it from the link EAS gives you.

This needs the Apple Developer Program (US$99/yr).

## Repo layout

```
apps/mobile        Phone app (Expo + React Native)
apps/admin         Admin panel (Next.js)
packages/shared    Logic shared by both (contrast checks now; answer checking later)
supabase/          Database migrations, security tests, server functions
docs/              Everything explained in plain English
```
