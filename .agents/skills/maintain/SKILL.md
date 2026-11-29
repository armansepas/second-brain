---
name: maintain
description: Health check and cleanup for the vault. Finds stale notes past review_after, drafts awaiting review, conflicts, orphans, broken links, index drift, duplicates, and raw files that are safe to delete, then fixes what is safe and asks about the rest. Use when the user says maintain, lint, review, clean up, what's stale, or update stale content.
---

# Maintain

Follow `AGENTS.md`. Today's date matters, so get it first.

## 1. Scan (report before changing anything)

- **Stale:** `review_after` < today, or a `status: stale` note.
- **Drafts:** `status: draft`, oldest first. These need the user's eyes.
- **Conflicts:** `[!conflict]` blocks that are still open.
- **Unchecked AI:** `[!ai]` blocks in otherwise verified notes.
- **Structure:** notes missing from their folder's `_<Topic>` entry note, entry notes not named `_<Folder>.md`, lesson folders with ~5+ notes but no entry note, topic folders missing from `index.md` (or wrong note counts), `[[links]]` that resolve to nothing, duplicate file names, folders nested deeper than `notes/<Topic>/`, lessons that break the writing style (walls of text, no diagram, ASCII diagrams, failing Mermaid check), captures that grew into walls, notes padded with empty or filler sections, near-duplicate notes (especially a general concept repeated across library topics), missing frontmatter.
- **Check-ins (captures):** habits past `review_after` (ask "still doing it? how's it going?"), gifts whose `occasion` has passed but are still `idea` or `bought`, and ideas left at `seed` for over 6 months (ask: keep, grow, or drop?). Record each answer as a dated bullet, then bump `review_after`.
- **Raw cleanup:** raw/ files ingested more than 30 days ago (per `log.md`) whose source note has the quotes and origin.

Present it as a short checklist with counts. Put the top 5 items first.

## 2. Fix

- **Safe, without asking:** index drift, missing map links, broken-link typos, frontmatter gaps.
- **Stale notes:** for each one, re-check the original source or the official docs, then do one of:
  - re-confirm it (bump `updated` and `review_after`; status stays as it was),
  - update it (old claim to `## History`, new claim cited, `status: draft`),
  - turn it into a pointer (link to the docs instead of a copied value),
  - archive it (`status: archived`).
- **Ask first:** merging duplicates, resolving conflicts, marking notes verified, deleting raw files. List the exact files, then wait for a yes.
- **Structural fixes** (merge, split, move, promote, splitting a topic) follow the `organize` skill.

## 3. Log and commit

Append one line to `log.md`: `- [date] maintain | 3 stale refreshed, 2 drafts pending, 4 raw deleted`.
Commit each kind of fix separately (e.g. `fix(react): refresh 3 stale notes`, `chore(vault): fix index drift`), per the `commit` skill.
