---
name: gift
description: Capture and track gift ideas for people, from idea to given. Use when the user mentions a gift, a present, something to buy for someone, an occasion like a birthday, or asks what gifts they planned.
---

# Gift

A gift is a small capture note that moves along a board. Follow the shared capture rules in `AGENTS.md`.

- **Folder:** `notes/Gifts/` (no entry note; the **Gift board** on `Home` lists them). Create the folder on first use.
- **Template:** `templates/Gift.md`. **Name:** `<Gift> for <Person>.md`, e.g. `Headphones for Sara.md`.
- **Properties:**
  - `for: "[[Person]]"`: always a link. If the person has no note yet, create one via the `person` skill (name only).
  - `occasion`: e.g. birthday 2027-03, New Year.
  - `state`: idea → planned → bought → given, or dropped.
  - `price`, `link`: always dated, e.g. "~100 EUR (as of 2026-11)". Then set `review_after` to +1 month, since prices and stock change.
- **Body:** my words in the abstract, close to verbatim. An `Options` table only when there are several candidates. `History` gets dated bullets ("(2026-12-02) bought").
- **Grill when vague:** "a gift for everyone" or "something for mom" with no occasion means using `grill-me` first (who, occasion, budget). One missing detail means `TBD` plus one question.
- **State changes** ("bought the headphones"): update `state`, add a History bullet, bump `updated`.
- **Check-in** (from `maintain`): the occasion has passed but `state` is still idea or bought, so ask "given, or dropped?"
