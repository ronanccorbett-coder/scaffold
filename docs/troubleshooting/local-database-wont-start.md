# The local database won't start

**Applies to:** `npm run db:start` and `npm run db:test` on a developer's Mac.

## Symptom

One of these:

- `docker: command not found (podman also not found)`
- `failed to resolve reference ".../postgrest:v17.1": not found`, repeated, then the database tests can't connect.

## Likely causes

1. **Docker Desktop isn't running, or its command isn't on the PATH.** Some installs don't add the `docker` command to the Mac's PATH (the list of folders the Mac searches for commands).
2. **The Supabase tool is copying staging's versions.** After `npx supabase link`, the tool saves the hosted project's service versions in `supabase/.temp/`. Some hosted versions (for example PostgREST `v17.1`) aren't published for local use.

## How to check

- Look for the whale icon in the menu bar. If it isn't there, open Docker from Applications.
- In Terminal, run `which docker`. If it prints nothing, it's cause 1.
- Run `cat supabase/.temp/rest-version`. If the version matches the "not found" error, it's cause 2.

## How to fix

1. **Put `docker` on the PATH:** Docker Desktop → Settings → Advanced → choose **System (requires password)** → Apply. Or add this line to `~/.zshrc`:
   ```
   export PATH="/Applications/Docker.app/Contents/Resources/bin:$PATH"
   ```
2. **Stop it using staging's version:** delete `supabase/.temp/rest-version` (it's only a cache, and git ignores it), then run `npm run db:start` again. Running `supabase link` again brings the file back, so repeat this step after a re-link.

## When to call a developer

The database starts, but `npm run db:test` fails. That's a real test failure, not a setup problem.
