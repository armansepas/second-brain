---
name: organize
description: Change the vault's structure. Covers creating a topic folder or note, merging, splitting, moving, renaming, and promoting shared concepts. Use when the user asks to merge, split, restructure, tidy, rename or move notes; when ingest needs a new topic; or when maintain finds duplicates or oversized notes. Not for adding knowledge (that's ingest).
---

# Organize

Follow `AGENTS.md`. Before starting, commit or stash any pending work, so each operation can be reverted on its own.
Do **one operation per commit** (see the `commit` skill).

## When to do what

| Signal | Operation |
|---|---|
| Two notes explain the same idea, or one is a stub (< ~5 lines) that only makes sense inside another | **Merge** |
| A note covers 2+ ideas you'd link separately, or is > ~150 lines (cheatsheets and worked examples are exempt) | **Split** |
| The same concept is explained in 2+ topics | **Promote** it to a shared topic (`React`, `Web`, `TypeScript`) |
| A note fits another topic better | **Move** |
| The title no longer matches the content | **Rename** |
| ≥ 3 notes would belong to a missing topic, or a clearly distinct area will grow | **New topic** |
| Fewer than 3 notes | Put them in the closest existing topic instead |
| A topic map lists > ~25 notes or has two clear sub-themes | **Split the topic** into two sibling topics, never subfolders |
| A note is wrong | Fix it in place, citing the correction (never delete to fix) |
| A note is obsolete | `status: archived`, with a `## History` line |

**Ask first** if an operation changes meaning: a merge, a split, a promote, a topic split, or anything touching `verified` notes. Show the plan in 2–4 bullets.
**No need to ask** for moves, renames, link fixes, or map and index updates.

## How

**New topic:**
1. Create `notes/<Topic>/`. The name is a broad noun in Title Case (`React`, not `React Hook Tips`).
2. Create the map `notes/<Topic>/<Topic>.md` (template below).
3. Add one line to `index.md` under Dev, Ideas or Life, with its note count.
4. Add a graph color group to `.obsidian/graph.json` → `colorGroups`: `{"query": "path:\"notes/<Topic>\"", "color": {"a": 1, "rgb": <int>}}`.
   Pick a color not used yet, and append it after the existing topic groups. The `[type:map]`, `path:sources` and `[status:stale]` groups stay first.

**New note:** create `notes/<Topic>/<Descriptive Title>.md` with the frontmatter from `AGENTS.md`. Write a one-paragraph summary first. Add the note to the topic map.

**Merge A into B:**
1. Keep the better title, and add the other title to `aliases`.
2. Take the union of the content. Keep every citation, and add `[!conflict]` where A and B disagree.
3. Combine `sources`. Take the newest `updated`. Set `status: draft` unless both were verified with the same content.
4. Re-point links (see below). Then delete A, since git keeps its history.

**Split:** each part becomes its own note with its own summary and citations. The original becomes the most general part, linking to the others.

**Promote:** move the general explanation into the shared topic. Leave a one-line summary plus a `[[link]]` in each place it came from.

**Rename or move:** use `git mv`. Add the old name to `aliases`, then re-point links.

**Re-point links:** Obsidian links by file name, so every form of the old link must be updated:
```bash
grep -rlF "[[Old Name" notes sources index.md | while read f; do
  sed -i 's/\[\[Old Name\([]|#]\)/[[New Name\1/g' "$f"; done
```

**After every operation:**
- Every note is in its map, every topic is in `index.md`, and no link is broken.
- Append a `log.md` line, e.g. `- [date] organize | merge A → B`.
- Commit.

## Map template

```markdown
---
type: map
status: draft
sources: []
created: YYYY-MM-DD
updated: YYYY-MM-DD
verified:
review_after:
aliases: []
tags: []
---

# <Topic>

One sentence on what this topic covers.

## Reading order

1. [[<Topic> Overview]]: one line

## Reference

## Not digested yet
```
