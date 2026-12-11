# Google sign-in hangs or fails in Expo Go

**Applies to:** Expo Go only. Real app builds return to `scaffold://` and don't have this problem.

## Symptom

You tap **Continue with Google** and pick an account. Then the pop-up either:

- says "Safari couldn't open the page because it couldn't connect to the server", or
- just keeps loading.

## Likely causes

After Google, Supabase sends you back to the address the app asked for, but only if that address passes its **Redirect URLs** check. If it fails, Supabase sends you to the **Site URL** instead, and the pop-up can't get back into Expo Go.

1. **The address uses a raw IP number.** In Expo Go the return address contains your Mac's address, like `exp://192.168.0.241:8081/--/auth/callback`. Supabase refuses any return address with a raw IP, even one added to the list exactly. It accepts the same address written with the Mac's network name, like `exp://Ronans-Laptop.local:8081/--/auth/callback`.
2. **The Redirect URLs list is missing `exp://**`.**
3. **The Site URL is still `http://localhost:3000`**, which gives the "couldn't connect" message.

## How to check

- When you run `npm run dev`, look at the address Expo prints under the QR code. If it shows numbers (`exp://192.168…`), it's cause 1. If it shows a name (`exp://Something.local…`), cause 1 is already fixed.
- In Supabase → Authentication → URL Configuration, check the Redirect URLs list and the Site URL (causes 2 and 3).

## How to fix

1. Find your Mac's local hostname: System Settings → General → Sharing → **Local hostname** (for example `Ronans-Laptop.local`).
2. Create `apps/mobile/.env.local` (git ignores it) with this line:
   ```
   REACT_NATIVE_PACKAGER_HOSTNAME=Ronans-Laptop.local
   ```
   Expo refuses to read this setting from `.env`, so it has to be `.env.local`.
3. In Supabase → Authentication → URL Configuration:
   - **Redirect URLs** include `exp://**` and `scaffold://**`.
   - **Site URL** is `scaffold://`.
4. Stop the dev server (Ctrl+C) and run `npm run dev` again. Then **scan the new QR code**, so that Expo Go loads the app from the new address.

## When to call a developer

- The address under the QR code shows a name, Supabase's settings match the above, and it still hangs.
- The iPhone and Mac are on the same Wi-Fi, but the phone can't load the app at all from the `.local` address. Some public or work networks block these names, so try a phone hotspot first.
