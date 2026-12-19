# Scaffold docs

**What this is:** the map of every document about how Scaffold works and how to run it.
**Where it lives:** the `docs/` folder in the code repository, and (from phase 3) the admin panel at `/docs`.
**Who needs it:** everyone: the owner, content writers, support, and developers.

Scaffold is a phone app that teaches NZ tradies and apprentices money skills (GST, tax, ACC, pricing, cash flow) in 3-minute lessons. It has a streak and XP to keep people coming back, much like Duolingo.

## Start here if something's broken

Go to [troubleshooting](troubleshooting/). Each page follows the same steps: **Symptom → Likely causes → How to check → How to fix → When to call a developer**.

## Map

| Doc                                                                                | What it covers                                                    | Status                                       |
| ---------------------------------------------------------------------------------- | ----------------------------------------------------------------- | -------------------------------------------- |
| [How it works: overview](how-it-works/overview.md)                                 | The whole system on one page                                      | Written (phase 1)                            |
| [Analytics and error tracking](how-it-works/analytics.md)                          | What we measure, and what we never collect                        | Written (phase 1)                            |
| [Glossary](glossary.md)                                                            | Every technical word explained                                    | Written (phase 1), grows each phase          |
| [Decision log](decisions.md)                                                       | Why things are built the way they are                             | Ongoing                                      |
| [Restore a backup](troubleshooting/restore-a-backup.md)                            | Getting the database back from a nightly backup                   | Written (phase 1)                            |
| [Google sign-in hangs in Expo Go](troubleshooting/google-sign-in-expo-go.md)       | When the Google pop-up won't return to the app                    | Written (phase 2)                            |
| [The local database won't start](troubleshooting/local-database-wont-start.md)     | Docker and version problems with `npm run db:start`               | Written (phase 2)                            |
| [Install and update the staging app](guides/install-and-update-the-staging-app.md) | Real app on a test iPhone, and sending it changes                 | Written (phase 2)                            |
| [Write a lesson in the editor](guides/write-a-lesson.md)                           | Creating units, cards, previewing and saving                      | Written (phase 3)                            |
| [Test unit on staging](guides/test-unit-on-staging.md)                             | Putting the dummy test unit on your iPhone, and removing it       | Written (phase 4)                            |
| [Add an admin](guides/add-an-admin.md)                                             | Giving someone access to the lesson editor                        | Written (phase 3)                            |
| [Sign-up and log-in](how-it-works/sign-in.md)                                      | Google sign-in, sign-up questions, sessions                       | Partly written (phase 2, in progress)        |
| Lessons and exercise types                                                         |                                                                   | Phase 4                                      |
| [XP, streaks and freezes](how-it-works/xp-and-streaks.md)                          | How XP and the streak are stored and shown                        | Partly written (pulled forward from phase 5) |
| Reminders                                                                          |                                                                   | Phase 5                                      |
| [Content pipeline](how-it-works/content-pipeline.md)                               | Draft → review → publish → rollback, and why lessons never vanish | Partly written (phases 3–4, in progress)     |
| Chests, Bolts and the Shop                                                         |                                                                   | Phase 5b                                     |
| Payments, premium, remote config, sponsor slot                                     |                                                                   | Phase 6                                      |
| Content style guide                                                                |                                                                   | Phase 3                                      |
| Privacy policy and terms (drafts for the lawyer)                                   |                                                                   | Phase 7                                      |
| Store listing                                                                      |                                                                   | Phase 7                                      |

Pages listed with a phase and no link haven't been written yet. They arrive with the code they describe.
