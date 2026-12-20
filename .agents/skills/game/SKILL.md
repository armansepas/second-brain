---
name: game
description: Turn a topic's lessons and interview bank into a playable 2D game note (encounters, multiple-choice challenges, a boss). A game note is plain markdown with a validated JSON payload that the companion arcade app reads. Use when the human asks for a game, a level, a quiz battle or gamified practice for a topic or subtopic.
---

# Game

A game note turns one topic into a **playable cartridge**: a short sequence of encounters, each a turn-based battle against a monster where each correct answer lands a hit, plus a boss. The companion arcade app (`../secondBrain-arcade`, a separate repo) discovers every note with `type: game`, bundles the challenges and the lessons they link to, and keeps XP, streaks and achievements in IndexedDB.

Follow `AGENTS.md` (trust, freshness, git, subagents). Load the `lesson` and `interview` skills' rules: **the lessons are the knowledge**, the game only asks and answers. Never invent a fact the lessons don't teach; if a challenge needs a gap filled, fix the lesson first.

## Where

```text
notes/<Topic>/
└─ <Topic> Game - <Name>.md    # flat in the topic folder (Interview/ is the only subfolder allowed)
```

- File name carries the topic and is unique across the vault: `JavaScript Game - Foundations.md`.
- One game note = one cartridge of **8–15 challenges** grouped into **3–4 encounters**, the last one `"boss": true`.
- Start from `templates/Game.md`. It shows the note shape and the exact JSON schema.
- The entry note `_<Topic>.md` lists the game in its **Practice** table: `| Game | [[<Topic> Game - <Name>]] | What it drills |`.

## Build a game

1. **Pick the scope.** A topic (`JavaScript`) or subtopic ("closures in JavaScript"). Read the topic's lessons and interview bank first.
2. **Choose 3–4 encounters**, each one cluster of related lessons. The last encounter is the boss (`"boss": true`), mixing the hardest ideas from the earlier ones.
3. **Write 2–4 challenges per encounter** (8–15 total, easy → mid → boss-hard). Each challenge:
   - one clear question, code in `"code"` when it helps (keep it short and runnable),
   - 3–4 `"options"` with exactly one right answer (`"answer"` is its 0-based index),
   - `"explanation"`: one or two sentences saying **why** the answer is right,
   - `"lesson"`: the exact note title that teaches it (must exist in the vault),
   - `"difficulty"`: `"easy" | "medium" | "hard" | "boss"`, and `"xp"` (10 easy, 15 medium, 25 hard, 40 boss).
   Good types: predict output, spot the bug, pick the right operator/combinator, compare two approaches, "which statement is true". Avoid trivia and ambiguity. Vary the position of the correct answer.
4. **Validate before committing:**
   - every `lesson` resolves to an existing note and actually teaches the answer,
   - unique `game_id`, encounter `id`s and challenge `id`s; stable forever — **never renumber or reuse a challenge id**, the app stores progress by id,
   - exactly one correct option per challenge, no duplicate options,
   - JSON parses, `schema_version` is `1`.
5. **Write the prose.** Short abstract, one bullet per encounter linking its lessons, then the `json` fence under `## Encounters`. Keep the prose true to the lessons; cite `sources` like the linked lessons do.
6. **Wire it up.** Add the row to the entry note's Practice table, append `log.md`:
   `- [date] game | <Topic> Game - <Name> → N challenges in M encounters (boss included)`.
   Commit (`feat(<topic>): add <Topic> Game - <Name>`) and push.

## Editing a game

- Keep existing `id`s and `game_id`; adding, rewording or reordering challenges is fine.
- Removing a challenge deletes players' progress on it; only do it when the challenge is wrong.
- Refreshing a topic (new docs/version): re-check the linked lessons, update answers and explanations to match, bump `updated`.

## Format rules

- Frontmatter `type: game`, `game_id`, `schema_version: 1`, `lessons` list, `sources`, `status: draft`, `generated_by`.
- No app code, scripts or assets in the vault — only the markdown note. The app lives in its own repo.
- Lesson links use **note titles only** (`"lesson": "JavaScript Event Loop"`), never paths or `[[…]]` in the JSON; the app resolves titles to files and bundles the lesson for in-game reading.
