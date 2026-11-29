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

## Layout

| Path | What | Who writes |
|---|---|---|
| `raw/` | Inbox: pastes, clips, doc dumps, brain dumps. Immutable. Deletable once ingested. Excluded from Obsidian search. | Human |
| `raw/assets/` | Images and attachments for raw items | Human |
| `sources/` | One note per ingested raw item: what it was, where from, key quotes. **Survives raw deletion**, so citations never break. Flat (split by year past ~500). | Agent |
| `notes/<Topic>/` | Atomic knowledge: one concept, idea, how-to, fact or list per file. **One folder level only**, one folder per topic (`TanStack Form`, `React`, `Gifts`). | Agent |
| `notes/<Topic>/_<Topic>.md` | The folder's **entry note** (its map), when it has one. The `_` prefix keeps it pinned at the top of the folder. It links the notes in reading order. | Agent |
| `index.md` | Lists **topics only**, one line each, grouped by area (Dev / Ideas / Life). Read this first, then the entry note. | Agent |
| `log.md` | Append-only history of ingests, answers filed, and maintenance | Agent |
| `Home.md` | The human's live dashboard. It embeds views from `dashboard.base` and updates itself from frontmatter. | Agent |
| `dashboard.base` | Obsidian Bases views: topics, needs review, due, recently changed, sources | Agent |
| `.obsidian/graph.json` | Graph colors: maps, sources, and one color group per topic folder | Agent |

Never put agent-written content in `raw/`. Never edit a file in `raw/`.

## Note format

File names are human titles in Title Case (`Rust Ownership.md`), unique across the vault.
Source notes are `src YYYY-MM-DD short-title.md`.

```yaml
---
type: concept | howto | scenario | capstone | idea | fact | list | person | source | map
status: draft | verified | stale | archived
sources: ["[[src 2026-11-29 rust book ch4]]"]   # or ["me"] for things the human told you
created: 2026-11-29
updated: 2026-11-29
verified:            # date the human confirmed it; empty until then
review_after: 2027-05-29
aliases: []
tags: []
---
```

Captures add `state` (their lifecycle) plus a few kind-specific properties. See "Captures" below.
`status` is about **trust** (draft, verified…) and `state` is about **progress** (idea, bought, active…). Never mix them.

Body: a one-paragraph summary first, then sections. Link generously with `[[Note Name]]`.
Every topic is listed in `index.md`. If a folder has an entry note, every note in that folder is listed in it.

### Topics and folders

- **Names stay fully descriptive** even inside a folder (`TanStack Form Validation`, not `Validation`). Obsidian links by file name, so names must be unique.
- **Shared concepts get their own topic.** Ideas that many sources touch (controlled inputs, schema validation) live once in a broad topic like `React` or `Web`. Library notes link to them instead of repeating them.
- **A new topic** means a new folder and a line in `index.md`. Prefer extending an existing topic over creating a narrow new one.
- **Entry notes (`_<Folder>.md`) only where they help.** The name is the folder name with a `_` prefix (e.g. `notes/TanStack Form/_TanStack Form.md`), so it sorts first and stands out. Link it as `[[_TanStack Form|TanStack Form]]`, and give it the plain topic name as an alias.
  - **Add one** when the folder has a reading order (lessons), or about 5+ notes that need a guide.
  - **Skip it** for capture folders (`People`, `Habits`, `Ideas`, `Life`), whose views on `Home` already list them, and for small folders. The `index.md` line then names the folder: `` `notes/People/` ``.
- **No nesting deeper than `notes/<Topic>/`.** Group areas in `index.md` sections, not folders.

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

- Look in the vault first: `index.md`, then the folder's `_<Topic>` entry note if there is one, then grep `notes/` and `sources/`. Never answer from `raw/` unless you are ingesting it.
- Cite the notes you used as `[[links]]`, and state their status and age when it matters:
  "per [[X]] (draft, 2026-11)".
- If the vault doesn't cover it, say so plainly, then answer from general knowledge marked as such.
- Good answers that synthesize several notes can be filed back as a new note, but only if the human agrees.

## Log format

One line per event, newest at the bottom, so `grep "^- \[" log.md | tail` works:
`- [2026-11-29] ingest | src 2026-11-29 rust book ch4 → +3 notes, ~1 updated`

## Three kinds of notes

| | **Lessons** | **Practice** | **Captures** |
|---|---|---|---|
| For | learning a concept or tool | applying it: a real problem worked through (scenario), or a whole project (capstone) | life and thoughts: gifts, people, habits, ideas, reminders |
| Area | Dev (and any learning topic) | same topic folder as its lessons | Life, Ideas |
| Size | as long as teaching needs | as long as the build needs | ~5–20 lines |
| Style | "Writing notes" | "Practice" + "Writing notes" | "Captures" |
| Template | `Note.md` | `Scenario.md`, `Capstone.md` | `Person`, `Gift`, `Habit`, `Idea`, `Capture` |
| Source | a raw doc → `sources/` | the topic's lessons and sources | me in chat → `sources: [me]` |

## Captures: life, ideas, reminders

Quick things I tell you: "gift idea: headphones for Sara", "remember the car insurance renews in March", "I want to track my workouts".

- **Pick the kind, then its template and folder:**

| Kind | `type` | Folder | Template | `state` values |
|---|---|---|---|---|
| Person | `person` | `notes/People/` | `templates/Person.md` | — |
| Gift idea | `gift` | `notes/Gifts/` | `templates/Gift.md` | idea → planned → bought → given · dropped |
| Habit or goal | `habit` | `notes/Habits/` | `templates/Habit.md` | active · paused · dropped |
| Idea | `idea` | `notes/Ideas/` | `templates/Idea.md` | seed → exploring → doing → done · dropped |
| Fact or reminder | `fact` | `notes/Life/` | `templates/Capture.md` | — |

- **Append before you create.** A fact about a person becomes a dated bullet in their person note. A thought about an existing idea goes in that idea's `## History`. Only create a new note for a new thing.
- **Link people.** Gifts set `for: "[[Name]]"`. Create the person note if it's missing, with just their name; never invent details about them.
- **Keep my words.** Write the core of what I said in the abstract callout, close to verbatim. No embellishment, no assumed preferences.
- **Too vague to act on** ("buy a gift for everyone": who? what occasion?): use `grill-me` *before* writing anything.
  **One small detail missing** (a date, a price): write `TBD` and ask once, in one short question. Don't block on it.
- **Dated facts:** prices, availability and links get "(as of YYYY-MM)" and `review_after` +1 month. Habits get `review_after` +1 month as a **check-in** date.
- **No diagrams, no lessons.** Captures are short. A table is fine when comparing options (e.g. three headphones).
- **These folders are created on first use** with the `organize` "New topic" steps. They don't exist yet.

## Practice: scenarios and capstones

Lessons teach *what* a tool does. Practice teaches *how to think* with it.

- **Scenario** (`type: scenario`): one realistic problem, like an interview question or a work task ("imagine… now you're asked to scale it").
  It walks the chain of thought: situation → the options (including ones outside the topic) → reasoning → build → a 30-second answer. Depth scales with the problem; questions to ask, a plan, bad practices and follow-ups appear when they add something.
- **Capstone** (`type: capstone`): one real project using the whole topic, told as a story.
  Each chapter goes: we want → first idea → why it breaks → what we do instead → the exact file, with commented code.
- **Where:** in the topic's folder, named `<Topic> Scenario - <Problem>.md` or `<Topic> Capstone - <Project>.md`, and listed under "Practice" in the entry note.
  If it depends equally on two or more topics, suggest an integration folder (`notes/<A> with <B>/`) and ask first.
- **Only use what the vault teaches or cites.** A scenario applies lessons; it doesn't invent new APIs. Facts still need citations, and the reasoning is the agent's (it's practice, so no `[!ai]` box around every opinion).
- **Supporting tools** (e.g. Zod in a forms scenario) are used the way a real project would, explained in one line, and listed in `uses` and in the "Supporting tools" table. Link their topic if it exists; otherwise write *no topic yet*.
- **Verify the code** whenever possible: type-check it, and run it if you can. Say what was verified, with versions, in a `[!ai]` "Verified" callout.
- **Folder trees** may be `text` code blocks (they're listings, not diagrams). Every file in the tree also gets a row in the "file · job · why there" table.

## Supporting topics

When a topic or practice note leans on another tool or concept that has no topic yet (TanStack Form → Zod, Router → TypeScript generics):
- Mark it *no topic yet* where it's used.
- **When the topic is finished, ask once:** "This leaned on Zod and X. Want topics for them?" Offer the options; don't create them unasked.
- Once one exists, replace *no topic yet* with a link (`[[_Zod|Zod]]`) everywhere it's mentioned.

## Writing notes: teach, visually

This section applies to **lessons and practice notes**. A lesson is a presentation to my future self, who has forgotten everything. It must be good enough to learn from cold.
Start every new note from `templates/Note.md`, and every map from `templates/Map.md`.

### Templates are a ballpark, not a form

The vault should feel **coherent**: same backbone, same section names, same callouts. But each note is **shaped by its content**, not by the template.

- **The backbone (always):** frontmatter → `[!abstract]` one-breath summary → the core content → `Related` and footnotes.
- **Optional sections** (marked `%% optional %%` in templates): include them only when they earn their place. Never pad a section to fill it.
- **New sections are welcome** when a concept needs one the template lacks (e.g. `Performance`, `Migration`, `How it works inside`, `Comparison`).
  Reuse an existing section name if one fits, so the same idea always has the same heading across the vault.
- **Scale with complexity:**

| The concept is… | Example | Shape |
|---|---|---|
| **tiny** | one option, one flag, a single function | abstract + Pattern/real example + one gotcha, ~20–40 lines. A diagram only if there's a flow. |
| **normal** | a concept such as validation or reactivity | the template's core sections, plus optional ones that help |
| **big** | an architecture, a scaling problem, a whole subsystem | the template plus extra sections, or split into several notes linked from the entry note |

The same goes for practice: a simple interview question can be situation → options → answer → a short build. A hard design problem gets the full chain.
- **Story before API.** Open with a concrete use case: who is building what, and what hurts. Explain the *why* before the *what*.
- **One running example per topic** (e.g. one signup form), built up note by note, so the pieces connect.
- **A picture wherever there's a shape.** Any flow, lifecycle, decision or structure gets a Mermaid diagram (only a truly tiny note may skip it):
  `flowchart` for flows and decisions, `sequenceDiagram` for who calls what and when, `stateDiagram-v2` for lifecycles.
  **Never draw ASCII-art diagrams** in code blocks.
- **Diagrams are claims.** Each diagram matches cited facts and has a one-line caption with a footnote.
- **No walls.** Paragraphs are at most 3 lines and sections cover one idea each. Use tables to compare things, and callouts for asides:
  `[!tip]`, `[!warning]`, `[!example]-`, `[!question]-`. Use headings and bold sparingly, as signposts.
- **Pattern, then real use.** For each concept, show the abstract shape first (**Pattern**), then the same thing in the running example (**In the signup form**, or whatever the topic's example is). Seeing both teaches what is general and what is specific.
- **Commented code.** Every snippet carries short `//` comments on the non-obvious lines, saying *what* the line does and *why*. Never show bare code.
- **Code in layers.** Show the 3–15 essential lines inline. Put full working files in collapsed `> [!example]- path` callouts.
- **Define terms on first use**, in one plain-English clause.
- **Nothing vague.** Every code step names its file path and says why the file lives there.
  Never write "etc.", "and so on", "simply", "just handle it", or "as needed": show the thing, or say plainly that it's out of scope.
  Every decision names the alternative and why it lost.
- **End with "Check yourself":** 2–3 collapsed questions, for active recall.
- **Validate diagrams** before committing:
  `node .agents/tools/mermaid-check/check.mjs "notes/<Topic>/"*.md`
  Run `npm i` in that folder first if `node_modules` is missing. Quote any label that contains symbols: `A["useForm()"]`.

## Git

The vault is a git repo (remote `origin` on GitHub, private), and `raw/` is git-ignored.

- **Pull first.** Before starting any new task that will change the vault, run `git pull --rebase` so you build on the latest notes, which may have been written on another device or by another agent.
  If the working tree is dirty, commit or stash first. If the pull hits a conflict, stop and show me the conflicting files; never resolve note conflicts silently.
- **Commit early and often**, one logical change per commit, as `type(scope): summary` (e.g. `feat(tanstack-form): ingest react docs`). The details are in the `commit` skill.
- **Push after committing.** At the end of every task, and every few commits on long tasks, run `git push`.
  If the push is rejected, run `git pull --rebase` and push again. If that hits a conflict, stop and show me the conflicting files.
  Don't push half-done work that leaves the vault broken (dangling links, a half-written note). Finish the step, commit, then push.

## Skills

Skills are agent-neutral and live in `.agents/skills/<name>/SKILL.md`. `.claude/skills` is a symlink to that folder, so Claude Code sees the same files.
Create or edit skills only in `.agents/skills/`. Keep them tool-agnostic: plain markdown, no agent-specific syntax.

**Load skills automatically.** At the start of each task, match it against the table below and load every skill it needs, without being told.
A task often chains several, e.g. a doc dump → `commit` (pull) → `grill-me` (if vague) → `ingest` → `commit` (commit + push) → `practice` offered at the end.
Only a trivial one-line edit or a quick answer skips skills; even then, still pull, commit and push.

| Skill | Use when |
|---|---|
| `ingest` | new material arrives: files in raw/, pastes, URLs, "remember X", "gift idea…" |
| `ask` | the user asks something the vault may already cover |
| `maintain` | a health check: "what's stale", "lint", "clean up", periodic review |
| `organize` | structural change: merge, split, move, rename, promote, a new topic or note outside an ingest |
| `commit` | at the start of a new task (pull), after finishing any change (commit), or when unsure about the format |
| `practice` | the user wants a scenario, an interview question, a worked problem or a capstone project for a topic |
| `grill-me` | a request is vague or under-specified; ask the right questions first, then deliver in one shot |
