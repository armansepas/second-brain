---
name: remember
description: Store standalone facts and reminders that aren't about a person, gift, habit or idea: renewals, account details without secrets, where things are, decisions made. Use when the user says "remember…", "note that…", "don't forget…".
---

# Remember

Follow the shared capture rules in `AGENTS.md`.

- **First, route it:** about a person → `person`. A gift → `gift`. A routine → `habit`. An idea → `idea`. Only what's left lands here.
- **Folder:** `notes/Life/` (no entry note). Create the folder on first use.
- **Template:** `templates/Capture.md`, `type: fact`. **Name:** what it's about (`Car Insurance Renewal.md`).
- **Body:** the fact in my words, plus context and the next action if there is one. Dates in `YYYY-MM-DD`.
- **Append, don't create.** A related fact goes in the existing note as a dated bullet.
- **Freshness:** facts that change (prices, contracts, addresses) get "(as of YYYY-MM)" and a `review_after` matching how fast they change.
- **Never store secrets** (passwords, card numbers, tokens). Say where they're kept instead, e.g. "in the password manager".
