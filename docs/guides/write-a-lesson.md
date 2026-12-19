# Write a lesson in the editor

**What this is:** how to create a unit, write its lessons and cards, and try them out, in the admin panel.
**Where it lives:** https://admin-scaffold.vercel.app (connected to **staging**). Code: `apps/admin/src/components/editor/` and `apps/admin/src/components/player/`.
**Who needs it:** authors (anyone with the `author` role; see [Add an admin](add-an-admin.md)).

## How content is organised

- A **unit** is one topic, like "GST basics". It has a title, a course, and the date its facts were checked.
- A **lesson** is 2–3 minutes long: usually 1–2 teaching cards and 5–8 questions.
- A **card** is one screen in the app. There are 10 types:

| Card type                 | What the learner does                                                   | Scored? |
| ------------------------- | ----------------------------------------------------------------------- | ------- |
| **Teaching card**         | Reads up to 40 words, taps Continue                                     | No      |
| **Multiple choice**       | Picks 1 of 2–4 options (shuffled by the app)                            | Yes     |
| **True or false**         | Taps True or False                                                      | Yes     |
| **Type a number**         | Types a number; $ and commas are fine                                   | Yes     |
| **Match pairs**           | Taps to match 3–5 pairs                                                 | Yes     |
| **Put in order**          | Taps 3–6 steps into order                                               | Yes     |
| **Calculator**            | Types their own numbers and sees a result                               | No      |
| **Fill the gap**          | Taps the word that fills the ___ in a sentence                          | Yes     |
| **Select all that apply** | Ticks every right answer (none missed, none extra)                      | Yes     |
| **Sort into two groups**  | Taps each item into one of two groups, like "Can claim" / "Can't claim" | Yes     |

Every scored card needs an **explanation**. Learners see it when they get it wrong, along with the right answer.

## Steps

1. **Log in** and click **New unit**. Give it a title and a course, then click **Create unit**. It starts as a draft with one lesson and one empty teaching card.
2. **Use the outline on the left.** Click **Unit details**, a lesson, or a card to edit it in the middle.
   - **Add card** adds a card after the one you've selected. Pick the type from the list.
   - When a card is selected, its buttons let you move it up or down, copy it, or remove it.
   - **Add lesson** adds a lesson at the end.
3. **Fix what's flagged.** Problems show in red under each box, and the outline shows "2 to fix" next to cards that need work. **Unit details** lists everything still to fix. The editor blocks the word "advice" and any alcohol references.
4. **Try it on the phone preview (right).** The selected card appears as it will in the app. Answer it and press **Check**: it's marked with the app's exact rules.
5. **Play the whole lesson** with the ▶ button next to the lesson. Wrong answers come back once at the end, just like the app.
6. **Save** (or press Cmd+S). Nothing is stored until you save. The page warns you if you try to leave with unsaved changes.

## Good to know

- **Drafts can be unfinished.** You can save half-done work, but a unit can't go for review until nothing is flagged. (Sending for review is the next piece being built.)
- **IDs never change.** Each unit, lesson and card gets an ID like `gst-basics-k3v9` when it's created. Renaming doesn't change it, so learners keep their progress. Copying a card gives the copy a new ID.
- **Two people editing at once:** if someone else saves the unit while you have it open, your save is refused, so nothing gets overwritten. You'll see a message with **Reload the latest version** (copy out your changes first).
- **Editing an approved unit** puts it back to draft, and it needs approving again. The app keeps showing the last approved copy until the new one is approved and published.
- **The preview is close, not exact.** It uses the same colours, sizes and marking rules as the app, but the app's fonts and animations differ slightly.
