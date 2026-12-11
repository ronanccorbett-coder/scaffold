# Restore a backup

**What this is:** how to get the database back from a nightly backup if data is lost or damaged.
**Where it lives:** GitHub → the repo → **Actions** → **Nightly backup**.
**Who needs it:** the owner or a developer, in an emergency.

## Symptom

Data is missing or wrong across many users, for example after a bad migration or an accidental delete.

## Likely causes

- A change to the database went wrong.
- Someone deleted rows by mistake in the Supabase Table Editor.

## How to check

1. Supabase → your project → **Table Editor**. Look at the affected tables.
2. GitHub → **Actions** → **Nightly backup**. Find the last run **before** the problem started. It needs a green tick, and its summary should not show the "No backup taken" warning.

## How to fix

> Restoring overwrites the database. Do it on **staging** first if you can, and tell users the app may be briefly unavailable.

1. Open that run and download the artifact `scaffold-production-…` (or `staging`). You get a `.zip` file.
2. Unzip it, then decrypt it on a Mac in Terminal (you'll be asked for the `BACKUP_PASSPHRASE` from your password manager):
   ```sh
   gpg -d scaffold-production.tar.gz.gpg > backup.tar.gz
   tar -xzf backup.tar.gz
   ```
   You now have `backup/roles.sql`, `backup/schema.sql` and `backup/data.sql`.
3. Restore into a **new, empty** Supabase project, not on top of the broken one: supabase.com → **New project**. Then get its connection string: **Project Settings** → **Database** → **Connection string**.
4. Restore. This needs `psql`, which you can install with `brew install libpq`:
   ```sh
   psql --single-transaction --variable ON_ERROR_STOP=1 \
     --file backup/roles.sql --file backup/schema.sql \
     --command 'SET session_replication_role = replica' \
     --file backup/data.sql --dbname "<connection string>"
   ```
5. In the new project's **Table Editor**, check the data looks right (for example, find a test account's profile).
6. Switching the app and admin panel over to the new project means changing their Supabase URL and keys, and re-running the auth setup. **Call a developer for this step.**

## When to call a developer

- Any step errors.
- You're not sure which backup to use.
- Only _some_ data needs restoring (that needs careful partial SQL, not a full restore).

Backups are kept for **30 days**. Once on Supabase Pro, use its built-in backups instead (Project → Database → Backups).
