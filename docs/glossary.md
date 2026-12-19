# Glossary

**What this is:** plain-English meanings of every technical word used in Scaffold's docs.
**Where it lives:** `docs/glossary.md`.
**Who needs it:** anyone who hits a word they don't know.

| Word                         | Meaning                                                                                                                                                                          |
| ---------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Admin panel**              | The private website where staff write, review and publish lessons.                                                                                                               |
| **Anon key**                 | A public Supabase key that's safe to put in the app. It only allows what RLS permits.                                                                                            |
| **Audit log**                | A table that records who changed what and when. It can't be edited.                                                                                                              |
| **Authenticator app**        | A phone app (like Google Authenticator) that shows a new 6-digit code every 30 seconds. Admins type one in after Google, as a second step. Also called TOTP.                     |
| **CI**                       | "Continuous integration": automatic checks GitHub runs on every code change.                                                                                                     |
| **Content schema**           | The rules for what a valid unit, lesson and exercise looks like (`packages/content-schema`). Every tool checks content against it.                                               |
| **Design tokens**            | The single file listing every colour, size and spacing value the app uses.                                                                                                       |
| **Docker**                   | Software that runs a mini copy of Supabase on your own computer for testing.                                                                                                     |
| **Draft**                    | A unit that's being written. Drafts never reach the app; only approved copies do.                                                                                                |
| **EAS**                      | Expo Application Services: builds the app in the cloud and sends it to the stores.                                                                                               |
| **Environment**              | A separate copy of the system: local, staging or production.                                                                                                                     |
| **Expo / Expo Go**           | The toolkit the app is built with. Expo Go is an app that can run early versions of Scaffold without a full build.                                                               |
| **Hash**                     | A short fingerprint of a document. If even one letter changes, the hash changes, so it's used to spot edits and stop people overwriting each other.                              |
| **Migration**                | A numbered file that changes the database's structure. Migrations run in order and are never edited after release.                                                               |
| **Monorepo**                 | One code repository holding several projects (the phone app, admin panel and shared code).                                                                                       |
| **PostHog**                  | The service that counts anonymous app events.                                                                                                                                    |
| **Release**                  | A numbered, frozen bundle of every live, approved unit. The app downloads the current release as one file (`releases/N.json`).                                                   |
| **Remote config**            | Settings in the `app_config` table that change the app without an app update.                                                                                                    |
| **RLS (Row Level Security)** | Database rules that decide which rows each person can see or change.                                                                                                             |
| **RPC**                      | "Remote procedure call": the app asking the database to run one of its functions, like `get_my_progress`.                                                                        |
| **Seed**                     | Starter data loaded into the local database only.                                                                                                                                |
| **Sentry**                   | The service that records crashes.                                                                                                                                                |
| **Service-role key**         | A Supabase master key that skips RLS. Never put it in the app or in git.                                                                                                         |
| **SHA-256 (fingerprint)**    | A way of turning a file into a short code. If even one character of the file changes, the code changes. The app uses it to check a downloaded release is complete and untouched. |
| **Source maps**              | Files that turn a crash report back into readable code locations.                                                                                                                |
| **Staging**                  | The online test copy of the system.                                                                                                                                              |
| **Streak freeze**            | Covers one missed day so the streak isn't lost. A user can hold up to 2.                                                                                                         |
| **Supabase**                 | The backend service: accounts, database, file storage and server functions.                                                                                                      |
| **Teaching card**            | A short card (up to 40 words) that explains one idea. Not scored. Called `info_card` in the code.                                                                                |
| **Test bot**                 | A pretend admin account used only by the test-unit script, on local or staging. Its email ends in `@scaffold.invalid`.                                                           |
| **Tolerance**                | On a "type a number" card, how far off an answer can be and still count as right.                                                                                                |
| **Unit / Lesson / Exercise** | How content is organised. A unit (e.g. "GST basics") has lessons. Each lesson is a short stack of exercises, like a true/false question or a teaching card.                      |
| **WCAG AA**                  | An accessibility standard. Here it means text must be dark or light enough against its background to read easily.                                                                |
| **XP**                       | "Experience points": points for finishing lessons. 10 per lesson, plus 5 for a perfect score.                                                                                    |
| **YAML**                     | A plain-text file format that's easy for people to read. Used for lesson files in `content/`.                                                                                    |
| **Zod**                      | The code library used to write the content schema and check content against it.                                                                                                  |
