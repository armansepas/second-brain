# Second Brain: agent rules

This is an Obsidian vault. The human reads it. The agent writes it.
Raw material goes in. Structured, linked, dated notes come out.

## Golden rules

1. **Pull first.** Run `git pull --rebase` before any new task that changes the vault.
2. **Commit early, commit often, then push.** Commit after **every** meaningful step, not at the end of the task:
   one note written, one restructure, one rule changed. Small scoped commits (`feat(react): add hooks lesson`) are the undo button for bad generation.
   **Push when the task is done** (and mid-task on long work), so GitHub always has the latest vault.
3. **Load skills yourself.** Never wait for me to name one. Read the skills table below, load every skill the task needs, and chain them as you go.
4. **Vague request? Grill first.** If you can't produce exactly what I need in one shot, use the `grill-me` skill and ask before generating. Never fill a vague request with guesses.
5. **Never invent, always cite.** See "Trust rules" below.
6. **Latest docs, never memory.** Before writing about any library, framework, tool or spec, fetch its **current official docs** (and changelog or release notes for recent changes) into `raw/`, and write from those.
   Your training memory is outdated. Use it only to know where to look, never as a source. Record the exact version and date fetched in the source note.
   When updating an existing topic, re-fetch the docs and check what changed since its source note's version.

## Layout

| Path | What | Who writes |
|---|---|---|
| `raw/` | Inbox: pastes, clips, doc dumps, brain dumps. Immutable. Deletable once ingested. Excluded from Obsidian search. | Human |
| `raw/assets/` | Images and attachments for raw items | Human |
| `sources/` | One note per ingested raw item: what it was, where from, key quotes. **Survives raw deletion**, so citations never break. Flat (split by year past ~500). | Agent |
| `notes/<Topic>/` | Atomic knowledge: one concept, idea, how-to, fact or list per file. **One folder level only**, one folder per topic (`TanStack Form`, `React`, `Gifts`). | Agent |
| `notes/<Topic>/Interview/` | The topic's **interview bank**: one file per subtopic, questions easy → expert, answers linking the lessons. The only subfolder allowed. | Agent |
| `notes/<Topic>/_<Topic>.md` | The folder's **entry note** (its map), when it has one. The `_` prefix keeps it pinned at the top of the folder. It links the notes in reading order. | Agent |
| `index.md` | Lists **topics only**, one line each, grouped by area (Dev / Ideas / Life). Read this first, then the entry note. | Agent |
| `log.md` | Append-only history of ingests, answers filed, and maintenance | Agent |
| `Curriculum.md` | The learning plan: which topics are done, what's left, and how to resume the curriculum runs. Read it before continuing the curriculum. | Agent |
| `Home.md` | The human's live dashboard. It embeds views from `dashboard.base` and updates itself from frontmatter. | Agent |
| `dashboard.base` | Obsidian Bases views: topics, needs review, due, recently changed, sources | Agent |
| `.obsidian/graph.json` | Graph colors: maps, sources, and one color group per topic folder | Agent |

Never put agent-written content in `raw/`. Never edit a file in `raw/`.

## Note format

File names are human titles in Title Case (`Rust Ownership.md`), unique across the vault.
Source notes are `src YYYY-MM-DD short-title.md`.

```yaml
---
type: concept | howto | scenario | capstone | person | gift | habit | idea | fact | list | source | map
status: draft | verified | stale | archived
sources: ["[[src 2026-11-29 rust book ch4]]"]   # or ["me"] for things the human told you
created: 2026-11-29
updated: 2026-11-29
verified:            # date the human confirmed it; empty until then
review_after: 2027-05-29
generated_by: "claude-opus-5-5 · high · Claude Code (T3 Code)"   # model · effort · harness that wrote it
levels: [junior, mid]   # levels of content in the note, see "Levels"
aliases: []
tags: []
---
```

Captures add `state` (their lifecycle) plus a few kind-specific properties, defined in each capture's skill.
`status` is about **trust** (draft, verified…) and `state` is about **progress** (idea, bought, active…). Never mix them.

### Provenance: `generated_by`

Every `.md` file an agent writes or rewrites (notes, sources, entry notes, captures) carries one line in its frontmatter saying **which model, at which effort level, in which harness**, wrote it:
`generated_by: "<exact model id> · <effort> · <harness>"`, e.g. `"claude-opus-5-5 · high · Claude Code (T3 Code)"`.
It exists so note quality can be judged, filtered and re-generated later by who made it.

- Use your **exact** model id, effort level (`low` · `medium` · `high` · `xhigh` · `max`, or the harness's own name for it) and harness. If you don't know one of them, write `unknown` for that part. Never guess.
- **Rewrites** (most of the note's body is yours) replace the line. **Small edits** (a link, a row, a typo) leave it alone.
- Everything written before this rule (up to 2026-11-29) was written by `claude-opus-5-5 · high · Claude Code (T3 Code)` (the human confirmed it) and is stamped with that.
- Human-written notes have no `generated_by`.
- Subagents set it too. The orchestrator tells them the model, effort and harness if they can't tell.

### Levels: `junior` · `mid` · `senior` · `nerd`

Levels say **how advanced a piece of content is**, not how notes are split. Quality and flow come first: **never break a note apart, or reorder it, just to group content by level.**

- **A note is a mix.** By default a lesson blends junior, mid and senior content in whatever proportion teaches the concept best: mostly junior with some mid, say, and a senior aside where it matters. When the human asks for a different mix ("more senior", "junior only", "skip the basics"), follow that.
- **Frontmatter `levels`** lists every level the note contains, lowest first: `levels: [junior, mid, senior]`.
- **Mark pieces inline.** Untagged text is at the note's lowest level. A piece above that gets a tag where it starts: on a heading (`### Rebasing shared branches #level/senior`, covering that section) or at the start of a paragraph or callout (`#level/mid Each rebased commit gets a new hash…`). Only tag what really is a level up. A note full of tags is a sign it's split wrong.
- **Scenarios** keep `level` (how hard the question is) and add `levels` (what their content covers).
- **`nerd` is a different league.** Internals, source code, specs, the things a senior engineer might not know. Nerd notes are their own notes (`<Topic> Nerd - <Subject>.md`, `levels: [nerd]`), never mixed into lessons. **Agents never write them on their own initiative**: not in curriculum runs, not as a follow-up, not to "complete" a topic. Only the human starts one, by asking for a nerd note on a named subject. The `nerd` skill has the process. Other notes may only list candidate subjects in the entry note's "Nerd corner", as plain text.

Body: a one-paragraph summary first, then sections. Link generously with `[[Note Name]]`.
Every topic is listed in `index.md`. If a folder has an entry note, every note in that folder is listed in it.

### Topics and folders

- **Names stay fully descriptive** even inside a folder (`TanStack Form Validation`, not `Validation`). Obsidian links by file name, so names must be unique.
- **Shared concepts get their own topic.** Ideas that many sources touch (controlled inputs, schema validation) live once in a broad topic like `React` or `Web`. Library notes link to them instead of repeating them.
- **A new topic** means a new folder and a line in `index.md`. Prefer extending an existing topic over creating a narrow new one.
- **Entry notes (`_<Folder>.md`) only where they help.** The name is the folder name with a `_` prefix (e.g. `notes/TanStack Form/_TanStack Form.md`), so it sorts first and stands out. Link it as `[[_TanStack Form|TanStack Form]]`, and give it the plain topic name as an alias.
  - **Add one** when the folder has a reading order (lessons), or about 5+ notes that need a guide.
  - **Skip it** for capture folders (`People`, `Habits`, `Ideas`, `Life`), whose views on `Home` already list them, and for small folders. The `index.md` line then names the folder: `` `notes/People/` ``.
- **No nesting deeper than `notes/<Topic>/`.** Group areas in `index.md` sections, not folders. The one exception is `notes/<Topic>/Interview/` (the `interview` skill).

## Trust rules: accuracy

The two failure modes are **wrong generation** and **stale truth**. These rules exist for them.

1. **Cite or label.** Every non-obvious claim traces to a source note, with a footnote `[^1]` or `(from [[src …]])`.
   Anything you add from your own knowledge goes in a callout:
   `> [!ai] Added context, not from a source` ... and it stays unverified until the human confirms it.
2. **Never invent.** No made-up dates, versions, prices, names, numbers or relationships. If you don't know, write `TBD` or ask.
3. **Quote what matters.** Before raw is deleted, the source note must hold the exact quotes behind the key claims, plus the URL, author, and date when known.
4. **Draft by default.** Everything you write starts `status: draft`. Only the human makes something `verified`, by saying so. Notes sourced from `me` are the exception: they are the human's own words, so they start `verified`.
5. **Show conflicts, don't resolve them silently.** When a new source disagrees with a note, keep both and add:
   `> [!conflict] [[src A]] says X; [[src B]] (newer) says Y.` Then ask the human.
6. **Supersede, don't erase.** When a fact changes, move the old version into a `## History` section with its date: `- (until 2026-11) X was true`.

## Trust rules: freshness

Every fact is one of three kinds:
- **Timeless:** math, concepts, personal history. No stamp needed.
- **Dated:** "(as of 2026-11, v5.2)". Required for versions, APIs, prices, availability, anything that "is currently" true.
- **Pointer:** "See the official docs: <url>". Use this for fast-changing facts instead of copying the value.

Set `review_after` from how fast the topic moves:

| Volatility | Examples | review_after |
|---|---|---|
| fast | prices, versions, availability, gift item still for sale | +1 month |
| medium | frameworks, tools, APIs, best practices | +6 months |
| slow | concepts, languages' core ideas, personal facts | +2 years |
| none | history, my own ideas, decisions made | leave empty |

When `review_after` has passed, the note is stale. Use it, but say that it is stale.

## Answering from the vault

Look in the vault first, cite the notes you used, and flag drafts and stale notes. The `ask` skill has the details. Never answer from `raw/`.

**Coverage on demand.** Most topics stay at normal lesson coverage. When I want a topic or a part of one covered completely ("elaborate on X", "I want to know everything about X", "X glides over Y"), the knowledge goes **into the notes** with the `enrich` skill, not only into a chat answer. Enrich is about **how many concepts are covered and how fully**, not level: it keeps the normal level mix, and nerd stays on request. When I ask for interview questions or interview prep, use the `interview` skill: a question the notes don't cover yet means the notes get filled in first.

## Log format

One line per event, newest at the bottom, so `grep "^- \[" log.md | tail` works:
`- [2026-11-29] ingest | src 2026-11-29 rust book ch4 → +3 notes, ~1 updated`

## What goes where

Each kind of note has its own skill, which holds its folder, template and rules. Load only the one the task needs.

| Kind | Skill | Folder | Template |
|---|---|---|---|
| Lesson (learning a framework, language, concept) | `lesson` | `notes/<Topic>/` | `Note.md`, `Map.md` |
| Practice (scenario, capstone) | `practice` (+ `lesson`) | the topic's folder | `Scenario.md`, `Capstone.md` |
| Complete coverage (every concept, fully explained) of a topic or subtopic I pick | `enrich` (+ `lesson`) | the topic's folder | `Note.md` |
| Interview questions + answers, easy → expert | `interview` (+ `lesson`) | `notes/<Topic>/Interview/` | `Interview.md`, `Interview Map.md` |
| Game (playable quiz-battle cartridge) | `game` (+ `lesson`, `interview`) | the topic's folder | `Game.md` |
| Nerd note (internals, only when the human asks) | `nerd` | the topic's folder | `Nerd.md` |
| Person | `person` | `notes/People/` | `Person.md` |
| Gift | `gift` | `notes/Gifts/` | `Gift.md` |
| Habit or goal | `habit` | `notes/Habits/` | `Habit.md` |
| Idea | `idea` | `notes/Ideas/` | `Idea.md` |
| Fact or reminder | `remember` | `notes/Life/` | `Capture.md` |

**Shared rules for captures** (person, gift, habit, idea, remember):
- They come from me, so cite `sources: [me]` and use `status: verified`. No source note.
- **Keep my words**, close to verbatim, in the abstract. No embellishment, no invented details.
- **Append before you create.** Add to an existing note as a dated bullet when one fits.
- **Short.** About 5–20 lines, no lessons, no diagrams.
- **Too vague** means `grill-me` first. **One detail missing** means `TBD` plus one short question.

## Git

The vault is a git repo (remote `origin` on GitHub, private), and `raw/` is git-ignored.
**Pull** before work, **commit** after every step as `type(scope): summary`, and **push** when the task is done. On a conflict, stop and show me. Details are in the `commit` skill.

## Subagents

Subagents cost tokens. Use them only when the work really splits, and keep them few.
- **At most 3 running at a time.** One or two is the norm; do the work yourself when it's small.
- **No automatic fan-out.** Don't spawn a scenario and a capstone agent per topic unless the human asks for practice notes.
- **Pick the cheapest model that fits.** Plain lessons from docs can run on a Sonnet model; save the strongest model for hard verification, capstones and reviews.
- Each subagent's notes record its own model in `generated_by`.

## Skills

Skills are agent-neutral and live in `.agents/skills/<name>/SKILL.md`. `.claude/skills` is a symlink to that folder.
Create or edit skills only in `.agents/skills/`, as plain markdown with no agent-specific syntax. **A new kind of note gets its own skill**, not a new section here.

**Load skills automatically**, and only the ones the task needs. Never wait to be told.
Tasks chain skills, e.g. a doc dump → `commit` (pull) → `grill-me` (if vague) → `ingest` → `lesson` → `commit` (commit + push).
A trivial one-line edit or a quick answer skips skills, but still pulls, commits and pushes.

| Skill | Use when |
|---|---|
| `commit` | the start of any task that changes the vault (pull), after each step (commit), at the end (push) |
| `grill-me` | a request is vague or has two readings; ask first, then deliver in one shot |
| `ingest` | docs, pastes, URLs or raw/ files to learn from (it routes captures to their skills) |
| `lesson` | writing or rewriting learning notes for a framework, language or concept |
| `practice` | a scenario, a worked problem or a capstone project for a topic (one interview question worked through as a full story) |
| `enrich` | I want a topic or a part of one covered completely (every concept, none glossed over): "enrich X", "I want to know everything about X", "elaborate on X", "this glides over X". Coverage, not level |
| `interview` | interview questions, an interview bank or interview prep for a topic or subtopic, easy → expert, with answers |
| `game` | a game, level, quiz battle or gamified practice for a topic or subtopic; writes a playable game note for the companion arcade app |
| `nerd` | only when the human explicitly asks for a nerd note on a named subject; never on your own |
| `person` | details about a specific person |
| `gift` | a gift idea, a present to buy, an occasion |
| `habit` | starting, tracking or pausing a habit or goal |
| `idea` | "idea:", "what if…", "I want to build…" |
| `remember` | any other fact or reminder ("remember…", "don't forget…") |
| `ask` | a question the vault may already answer |
| `maintain` | a health check: stale notes, drafts, check-ins, broken links, raw cleanup |
| `organize` | structural change: merge, split, move, rename, promote, a new topic |
