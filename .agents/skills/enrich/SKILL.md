---
name: enrich
description: Take a topic or a subtopic the human names from "good enough" to complete and deep, so they truly understand it from the basics to how it works inside. Audits what the vault has against the full official scope, then fills every gap and deepens every thin note. Use when the human says enrich, "I want to know everything about X", "go deep on X", "elaborate on X", "this glides over X", "X is incomplete", or names a whole topic (TypeScript) or one part of it (types and interfaces in TypeScript, Hono middleware, backend middleware in general) to master.
---

# Enrich

Normal lessons are enough for most topics. **Enrich is for the few the human picks to master.**
After an enrich, the human should understand the scope from zero to how it works inside, and could answer a hard senior interview on it from these notes alone.

Follow `AGENTS.md` (trust, freshness, git, subagents) and the `lesson` skill's writing rules (load it too). **Latest docs, never memory** matters most here.

## 0. Scope: topic or subtopic

The human names the scope. It can be:
- **a whole topic:** `TypeScript` (every subtopic of that topic);
- **a subtopic:** "types and interfaces in TypeScript" (only that, but all of it);
- **a cross-topic theme:** "middleware in Hono and backend in general". The general idea goes in the shared topic (`Node Backend`, `Web Platform`), and the library specifics go in the library's topic, linked both ways (see "Topics and folders" in `AGENTS.md`).

Only the scope gets enriched. Other topics stay as they are, even if they're thin.
If the scope or the goal is unclear (everything about it, or one angle? for work, for interviews, out of curiosity?), use `grill-me` first.

## 1. Read what the vault has

The topic's entry note, every lesson in scope, its source notes, its practice notes, and its `Interview/` bank if there is one. Note each note's `generated_by` and version.

## 2. Build the full syllabus from primary sources

Fetch into `raw/<date> <slug>-enrich/`, newest versions:
1. the **official docs, whole section in scope** (every page in the table of contents, not just the guides);
2. the **API reference**, the **spec** or RFC when there is one, and the **changelog** or release notes;
3. the project's own **design documents and maintainers' writing**, when they explain *why* it works the way it does.

From them, list **every subtopic** in scope. Then walk each one down the **depth ladder**:

| Rung | The question it answers | Level |
|---|---|---|
| What | What is it, what problem does it solve? | junior |
| Use | How do I use it? Every option and form, not only the common one. | junior · mid |
| Patterns | How is it used in real code, and what are the trade-offs against the alternatives? | mid |
| Inside | How does it work under the hood? What happens, step by step, when it runs? | senior |
| Edges | Gotchas, edge cases, error modes, performance, security, version differences | senior |
| Around | How it fits the ecosystem: what it composes with, what replaced it or is replacing it | mid · senior |

**"Inside" is senior content, not nerd.** It explains the mechanism well enough to predict behaviour and debug it: the phases, the data flow, what triggers what (e.g. state update → render → reconcile → commit → browser layout and paint).
Source-code walks, spec algorithms line by line and benchmarks are **nerd** territory. List those in the entry note's "Nerd corner"; never write them here.

## 3. The coverage map: show it, then go

Write the map as a table, one row per subtopic: **rungs covered now** (✓ / thin / ✗) → **the gap** → **the action** (extend `[[Note]]`, rewrite it, new note `<Title>`).

- **Small scope** (≤ ~3 notes touched): state the plan in 2–3 lines and go.
- **Bigger scope:** show the map with the number of new and updated notes, then wait for a go. The human may cut rows.

Send the map with your harness's "show the user" tool if it has one, so it's read in full.

## 4. Write

- **Extend before you create.** A thin note gets its missing rungs as new sections. A note that's wrong or shallow throughout gets rewritten (the `lesson` skill), and a rewrite replaces `generated_by`.
- **New notes** for subtopics with no home. One concept per note. Over ~150 lines, split it (the `organize` skill) and link the parts in reading order.
- **Every rung, every subtopic,** unless it really doesn't apply (say so in the coverage map, not in the note).
- **Keep the running example** of the topic, and push it into the harder cases. Every "Inside" section gets a diagram of the real flow (`sequenceDiagram` or `flowchart`), and every edge case gets code that shows it.
- **Levels:** tag the new senior pieces inline (`#level/senior`) and update `levels` in the frontmatter. Quality and flow still come first: never split or reorder just to group levels.
- **Cite everything** from the fresh sources. When a fresh source disagrees with an older note, add a `[!conflict]` and ask (trust rule 5). When an API changed, move the old fact to `## History`.
- **Mark the note:** add `enriched` to its `tags`.
- Commit after each note or small group of notes (`feat(<topic>): enrich <subtopic>`).

## 5. Verify

The `lesson` skill's checks: code type-checked and run in a scratch project with the real packages (note the versions in an `[!ai]` "Verified" callout), the Mermaid check, every `[[link]]` resolving.
Then do the **completeness check**: every docs page in scope maps to a note section, and every subtopic reaches every rung that applies.

## 6. Wire it up

1. **Entry note:** update the reading order and journey diagram. Add or update its `## Coverage` section: what was enriched, when, and against which version, e.g. `- 2026-12-01 · enriched: types and interfaces (TypeScript 7.0.2)`. A whole-topic enrich also adds `enriched` to the entry note's `tags`.
2. **`index.md`:** refresh the topic's line if its scope grew.
3. **Interview bank:** if the topic has an `Interview/` folder, add questions for the new material (the `interview` skill). If it has none, ask once: "Want an interview bank for this?"
4. Append to `log.md`: `- [date] enrich | <scope> → +N notes, ~M updated (<version>)`. Commit and push.

## Cost

Enrich is the most expensive thing the vault does after nerd notes. Whole topics can split by subtopic across subagents (at most 3; Sonnet for plain lessons, the strongest model for the "Inside" and "Edges" rungs and for the final review). Give each subagent the coverage-map rows it owns, the sources folder, and the model · effort · harness for `generated_by`.
