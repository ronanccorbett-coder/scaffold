# content/

**What this is:** the optional "lessons as files" route (plan §6, path A). Each unit is one YAML file you can read, edit and compare in Git.
**Where it lives:** `content/<course>/<unit>/<unit>.yaml`. The main place to write lessons is the admin panel (path B). The database is the working source of truth (addendum Q4).
**Who needs it:** developers and anyone who prefers writing lessons in a text editor.

**This folder ships empty on purpose.** There are no demo or sample modules. Every lesson is written by a person and checked by our reviewer before it's published. Test data lives in `tests/fixtures/`, never here.

## The shape of a unit

The rules live in `packages/content-schema` and are checked everywhere: by the command-line tool, the admin panel, the app and CI.

```
Unit        id, course, title, summary (optional), factsAsOf (YYYY-MM-DD), lessons
└─ Lesson   id, title, exercises (1–20)
   └─ Exercise, one of 7 types:
      info_card        a teaching card, 40 words or fewer, not scored
      multiple_choice  2–4 options, answer = which one (counting from 0)
      true_false       a statement, answer true or false
      number_input     answer, tolerance (how far off still counts), format number/dollars/percent
      match_pairs      3–5 left/right pairs
      order_steps      3–6 steps, written in the RIGHT order (the app shuffles them)
      calculator       inputs + a formula, not scored, always shows the learning disclaimer
```

- Every scored exercise needs an **explanation**: one or two sentences shown when the answer is wrong.
- **IDs** look like `what-gst-is-k3v9` (a slug plus 4 random characters). Don't change an ID after publishing: progress and analytics hang off it.
- **Wording rules** are checked automatically. Don't use the word "advice" or "advise", and include no alcohol references.

The command-line tool (`content:new`, `content:validate`, `content:push`, `content:pull`) is being built in phase 3. This README will list the commands when they exist.
