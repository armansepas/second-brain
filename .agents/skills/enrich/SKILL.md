---
name: enrich
description: Enrich lessons and build or extend their linked interview bank by default. Covers every concept in its scope, each fully explained instead of glossed over. Audits what the vault has against the full official scope, then fills every missing concept and expands every thin one. Use when the human says enrich, "I want to know everything about X", "elaborate on X", "this glides over X", "X is incomplete", or names a whole topic (TypeScript) or one part of it (types and interfaces in TypeScript, Hono middleware, backend middleware in general) to cover fully.
---

# Enrich

Normal lessons are enough for most topics. **Enrich is for the few the human picks to cover completely.**

## Enrich is coverage, not level

Two separate axes, never mixed:

| Axis | What it measures | Set by |
|---|---|---|
| **Coverage** (enrich) | **how many concepts** the notes cover and **how fully** each one is explained | this skill |
| **Level** (`junior` · `mid` · `senior` · `nerd`) | **how advanced** a piece of content is; `nerd` goes beyond senior | "Levels" in `AGENTS.md` |

- An enrich keeps the **default level mix** (junior, mid and senior blended as each concept needs), unless the human asks for another mix ("enrich TypeScript generics, senior-heavy").
- An enrich **never adds nerd content on its own.** If the human asks for nerd level too, those parts go through the `nerd` skill, as separate nerd notes. Subjects worth a nerd note go in the entry note's "Nerd corner" as plain text.
- After an enrich, nothing in scope is missing and nothing is glossed over: at its levels, the notes are as complete as the official docs.

Follow `AGENTS.md` (trust, freshness, git, subagents) and load both `lesson` and `interview`. Include interview practice automatically unless the human explicitly opts out. **Latest docs, never memory** matters most here.

## Build a junior → mid → senior learning path

By default, a learner can start at the foundations and grow into senior decisions. “Senior-heavy” adds depth to the destination while retaining the way in. Honor explicit limits such as “senior only” or “skip the basics”.

- **Junior** — introduce the problem and vocabulary, walk through a small runnable example and ask the learner to predict the result.
- **Mid** — extend the example into a realistic task. Have the learner implement a change, diagnose a common failure and verify the fix independently.
- **Senior** — change a constraint such as load, contention or reliability. Compare designs, explain the failure modes and use evidence to defend a choice.

Trace prerequisites for each major skill in the coverage map. Extend thin foundations and link exact sections when another topic already teaches them. Keep natural lesson flow. A specialist lesson may stay advanced when its prerequisites are accessible. Never add level tags without teaching the corresponding material.

In the entry note, give a starting point, linked steps and a concrete readiness check at each stage. Pair each stage with matching interview questions when enabled. During verification, follow the route from cold and check that the learner has been taught everything each checkpoint requires. Interview difficulty alone cannot establish lesson coverage.

## 0. Scope: topic or subtopic

The human names the scope. It can be:
- **a whole topic:** `TypeScript` (every concept in that topic);
- **a subtopic:** "types and interfaces in TypeScript" (only that, but all of it);
- **a cross-topic theme:** "middleware in Hono and backend in general". The general idea goes in the shared topic (`Node Backend`, `Web Platform`), and the library specifics go in the library's topic, linked both ways (see "Topics and folders" in `AGENTS.md`).

Only the scope gets enriched. Other topics stay as they are, even if they're thin.
If the scope, the goal or the level mix is unclear, use `grill-me` first.

## 1. Read what the vault has

The topic's entry note, every lesson in scope, its source notes, its practice notes, and its `Interview/` bank if there is one. Note each note's `generated_by` and version.

## 2. Build the full syllabus from primary sources

Fetch into `raw/<date> <slug>-enrich/`, newest versions:
1. the **official docs, whole section in scope** (every page in the table of contents, not just the guides);
2. the **API reference**, the **spec** or RFC when there is one, and the **changelog** or release notes;
3. the project's own guides on patterns, migration and pitfalls.

From them, list **every concept** in scope: every feature, option, form, API, pattern and rule the docs teach, including the small and rarely used ones. Then check how fully each one is explained:

| A concept is fully covered when the notes say… |
|---|
| what it is and what problem it solves |
| how to use it, **every form and option**, not only the common one |
| how it's used in real code, and when to pick it over the alternatives |
| how it behaves: what happens when it runs, as far as the note's levels go |
| its gotchas, edge cases, error messages, and version differences |
| how it connects to the topic's other concepts (linked) |

## 3. The coverage map: show it, then go

Write the map as a table, one row per concept: **covered now** (✓ / thin / ✗) → **what's missing** → **the action** (extend `[[Note]]`, rewrite it, new note `<Title>`).

- **Small scope** (≤ ~3 notes touched): state the plan in 2–3 lines and go.
- **Bigger scope:** show the map with the number of new and updated notes, then wait for a go. The human may cut rows.

Send the map with your harness's "show the user" tool if it has one, so it's read in full.

Include the release tracker and planned interview sets and counts in the map. For a subtopic, cover only the requested material and preserve unrelated sets.

## 4. Write

- **Extend before you create.** A thin note gets the missing concepts and parts as new sections. A note that glosses over most of its content gets rewritten (the `lesson` skill), and a rewrite replaces `generated_by`.
- **New notes** for concepts with no home. One concept per note. Over ~150 lines, split it (the `organize` skill) and link the parts in reading order.
- **Keep the running example** of the topic, and extend it to show the new concepts. Every concept gets code that shows it, and a diagram where there's a shape.
- **Levels:** write at the agreed mix, set `levels` in the frontmatter, and tag inline as usual. Quality and flow come first: never split or reorder just to group levels.
- **Cite everything** from the fresh sources. When a fresh source disagrees with an older note, add a `[!conflict]` and ask (trust rule 5). When an API changed, move the old fact to `## History`.
- **Mark the note:** add `enriched` to its `tags`.
- Commit after each note or small group of notes (`feat(<topic>): enrich <subtopic>`).

### Keep a living What Is New note

Follow [[JavaScript What Is New]]. For each versioned topic create or update one `<Topic> What Is New` note in place, even on a subtopic pass. Limit that pass to relevant changes. For unversioned concepts use a dated Coverage entry when there is no release stream.

1. Read the previous checkpoint. Fetch official releases, migration notes and compatibility references through the latest stable version. Cite dated source notes and record the old and new versions, release dates when known, and date checked. On the first pass establish a baseline.
2. Explain each relevant change through a concrete before/after example, its impact, compatibility limits and upgrade action. Link the exact teaching sections. Distinguish new upstream features from newly documented older concepts and previews. Separate standards from implementation support.
3. Keep a dated History of earlier checkpoints. On a repeat check with no change, record that once without duplicating entries. Refresh affected lessons and interview questions, preserve prior behavior with its version, and test examples against named versions.
4. Set review_after to one month from the check. Include the official URLs and last compared version for the next refresh. Link the tracker from the entry note, Coverage and index. Report the checkpoint in the log.

### Interview questions after lessons

Use [[_JavaScript Interview]] as the working example. Follow the `interview` skill for file names, numbering, answer format and verification.

- Create the bank if absent. Group related lessons into sets and aim for 12 distinct questions per new set, three per tier from easy through expert. Weight hard and expert more heavily for senior prep. Respect explicit difficulty requests.
- For existing banks, audit coverage first. Add only missing questions, preserving existing numbers and wording unless an answer needs correction. A repeat run with no gaps adds nothing.
- Mix predictions, debugging and design decisions using the running example. Hide the explanation in a collapsed Answer callout. End with a **Learn it** link to the precise lesson heading. Fill and commit any teaching gap before asking about it.

## 5. Verify

The `lesson` skill's checks: code type-checked and run in a scratch project with the real packages (note the versions in an `[!ai]` "Verified" callout), the Mermaid check, every `[[link]]` resolving.
Then do the **completeness check**: every docs page in scope maps to a note section, and every concept on the syllabus is fully covered.

## 6. Wire it up

After updating the maps, follow the lesson skill’s **Reading journey** steps for the whole affected route, including What Is New, existing lessons and interview sets. Preserve links across the edges of a partial enrichment.

1. **Entry note:** update the reading order and journey diagram. Add or update its `## Coverage` section: what was enriched, when, and against which version, e.g. `- 2026-12-01 · enriched: types and interfaces (TypeScript 7.0.2)`. A whole-topic enrich also adds `enriched` to the entry note's `tags`.
2. **`index.md`:** refresh the topic's line if its scope grew.
3. **Interview bank:** recount actual headings by tier and set, refresh the bank index and link it from Practice and the topic’s index line. Verify every answer and section link. Log the question delta and lessons changed per the `interview` skill. Skip this step only on explicit opt-out.
4. Append to `log.md`: `- [date] enrich | <scope> → +N notes, ~M updated (<version>)`. Commit and push.

## Cost

Enrich is the most expensive thing the vault does after nerd notes. Whole topics can split by subtopic across subagents (at most 3; Sonnet for plain lessons, the strongest model for the tricky concepts and the final completeness review). Give each subagent the coverage-map rows it owns, the sources folder, the level mix, and the model · effort · harness for `generated_by`.
