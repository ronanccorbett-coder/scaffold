# Install and update the staging app on an iPhone

**What this is:** how to put the real Scaffold app (pointed at **staging**) on a test iPhone, and how to send it code changes without your Mac.
**Where it lives:** builds and updates are on expo.dev → **ronanccs-team** → **scaffold**. Settings are in `apps/mobile/eas.json` and on Expo under **Environment variables → preview**.
**Who needs it:** the owner and testers.

## Words used here

- **Build:** the installed app itself. Expo makes it in the cloud (EAS Build). You only need a new one when _native_ parts change: a new native library, an Expo SDK upgrade, the app icon, or the version number.
- **Update:** new app code (screens, text, logic) sent to builds that are already installed (EAS Update). Most changes are updates.
- **Channel:** which stream of updates a build listens to. Staging builds listen to `staging`.

## One-time: register an iPhone

Each test iPhone must be registered with Apple before a build can be installed on it.

1. In Terminal: `cd ~/Documents/scaffold/apps/mobile && npx eas-cli@latest device:create`
2. Choose the **ronanccs-team** account and the Apple team **RONAN CHARLES CORBETT (Individual)**.
3. Open the link it shows **on the iPhone, in Safari**. Allow the profile download.
4. On the iPhone: **Settings → General → VPN & Device Management** → the downloaded profile → **Install**.

A phone registered _after_ a build can't install that build. Make a new build (below).

## Make a staging build

1. In Terminal: `cd ~/Documents/scaffold && npm run build:staging:ios`
2. The first time, it asks you to log in to Apple and lets Expo create the signing certificate and profile. Say yes to each.
3. Wait for the build on expo.dev (about 15–30 minutes, longer in the free queue).
4. Open the install link or QR code it gives you **on the iPhone**.
5. The first time, turn on **Developer Mode**: iPhone **Settings → Privacy & Security → Developer Mode** → on, then restart the phone.

Cost: Expo's free plan includes a limited number of iOS builds a month, so don't rebuild for code-only changes.

## Send a code change (update)

1. Make sure the checks pass: `npm run check`.
2. In Terminal: `cd ~/Documents/scaffold && npm run update:staging -- --message "What changed"`
3. On the iPhone, fully close the app (swipe it away) and open it. It downloads the update in the background. **Close and open it once more** to see the change.

Updates only reach builds with the same app **version** (`version` in `apps/mobile/app.json`, runtime policy `appVersion`). Changing the version means a new build.

## Troubleshooting

- **"Unable to install" on the iPhone:** the phone wasn't registered when the build was made. Register it, then build again.
- **The update doesn't show:** close and reopen the app twice. Then check expo.dev → **Updates** that it went to the `staging` channel.
- **"The app isn't connected to its server":** the Supabase settings are missing from Expo's **preview** environment variables. Updates and builds use those, not your Mac's `.env`.
