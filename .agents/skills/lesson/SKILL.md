---
name: lesson
description: Write or rewrite learning notes (lessons) for a framework, language, library or concept as visual, story-driven teaching notes with diagrams, Pattern + real examples, and commented code. Use when ingesting docs or articles to learn from, when asked to explain or teach a topic into the vault, or when rewriting a lesson note.
---

# Lesson

A lesson is a presentation to my future self, who has forgotten everything. It must be good enough to learn from cold.
Follow `AGENTS.md` (trust, freshness, git). **Fetch the latest official docs first** (golden rule 6). Never write a lesson from memory. Start each note from `templates/Note.md`, and the topic's entry note from `templates/Map.md`.

## Shape: a ballpark, not a form

- **Backbone (always):** frontmatter → `[!abstract]` one-breath summary → the core content → `Related` and footnotes.
- **Optional sections** (marked `%% optional %%` in the template): only when they earn their place. Never pad.
- **New sections are welcome** when the concept needs one (`Performance`, `Migration`, `How it works inside`, `Comparison`). Reuse an existing section name when one fits.
- **Scale with complexity:**

| The concept is… | Example | Shape |
|---|---|---|
| **tiny** | one option, one flag, a single function | abstract + Pattern/real example + one gotcha, ~20–40 lines |
| **normal** | validation, reactivity | the template's core, plus optional sections that help |
| **big** | an architecture, a subsystem | template + extra sections, or split into notes linked from the entry note |

## Writing rules

- **Story before API.** Open with a concrete use case: who is building what, and what hurts. The *why* before the *what*.
- **One running example per topic** (e.g. one signup form), built up note by note.
- **A picture wherever there's a shape.** Use Mermaid: `flowchart` (flows, decisions), `sequenceDiagram` (who calls what, when), `stateDiagram-v2` (lifecycles). **Never ASCII-art diagrams.** Folder trees in `text` blocks are fine.
- **Diagrams are claims:** each one matches cited facts and has a one-line caption with a footnote.
- **No walls.** Paragraphs ≤ 3 lines, one idea per section. Use tables to compare, and callouts for asides: `[!tip]`, `[!warning]`, `[!example]-`, `[!question]-`.
- **Pattern, then real use.** Show the abstract shape (**Pattern**), then the same thing in the running example.
- **Commented code.** Short `//` comments on the non-obvious lines saying what and why. Never show bare code.
- **Code in layers.** Show 3–15 lines inline. Collapse full files in `> [!example]- path`.
- **Define terms on first use**, in one plain-English clause.
- **Nothing vague.** Every code step names its file path and why the file lives there. No "etc.", "simply", "just handle it" or "as needed". Every decision names the alternative and why it lost.
- **End with "Check yourself":** 2–3 collapsed questions.
- **Cite** every claim from the source (`[^n]` → `[[src …]]`). Your own additions go in `[!ai]` callouts.

## Levels

Follow "Levels" in `AGENTS.md`. In short:
- **Default mix:** junior, mid and senior content blended in one cohesive note, in the proportion the concept needs. A different mix only when the human asks for one.
- **Never split or reorder for levels.** Write the best lesson first, then mark it.
- Set `levels` in the frontmatter, and tag the pieces above the note's lowest level inline (`#level/mid`, `#level/senior`) on their heading or at the start of their paragraph.
- **No nerd content in lessons.** If a subject deserves one, add it as plain text to the entry note's "Nerd corner" and leave it. The human decides.

## Verify

- **Diagram readability:** Use `flowchart TB` for long journeys and chains of labeled nodes. Keep compact flows horizontal when they fit. Check dense diagrams at a normal note width (about 600–750 px). Preserve clickable node titles and check that wide branches scroll to both edges with the vault’s `mermaid-readable` snippet. Syntax checks alone cannot detect tiny labels.
- **Diagrams:** `node .agents/tools/mermaid-check/check.mjs "notes/<Topic>/"*.md` (run `npm i` in that folder first if needed). Quote labels with symbols: `A["useForm()"]`.
- **Code:** type-check it in a scratch project with the real packages, and run it if you can. Record what was verified, with versions, in an `[!ai]` "Verified" callout.
- **Links:** every `[[link]]` resolves.

## Supporting topics

When a lesson leans on a tool or concept with no topic yet (TanStack Form → Zod):
- Use it realistically, explain it in one line, and mark it *no topic yet*.
- **When the topic is finished, ask once:** "This leaned on Zod. Want a Zod topic?" Also offer practice (the `practice` skill).
- Once the topic exists, replace *no topic yet* with a link (`[[_Zod|Zod]]`).

## Reading journey

Maintain the same Previous, map and Next footer for ordinary and enriched topics. The journey starts at the link in `index.md` and continues across topics. Choose what a reader should study next, even when the subjects differ. Keep Related links for optional detours.

1. Update the topic map first. Mirror its reading order in `.agents/tools/reading-order.txt`. Use one exact filename without the extension per line. Start each group with its underscore map and separate groups with a blank line. Include each map, lesson, reference, scenario, capstone and interview set once. Keep interview sets together under their own map in bank order. For overlapping paths, place shared notes once and leave alternate routes on the map.
2. When adding, moving, renaming or removing a note, update the order and run `python3 .agents/tools/navigation.py --write` from the vault root. Keep all authored material above the final generated `[!lesson-nav]` callout. The tool refreshes progress, neighbors and map links, including across group boundaries. Only the first and last pages omit a direction.
3. Run `python3 .agents/tools/navigation.py` and require zero pending changes. Review the diff including neighboring topics and commit the order and affected footers with the change. If the first map changes, update the start link in `index.md` too. Footer-only edits preserve provenance and verification dates.

## Wire up

- Notes go in `notes/<Topic>/`, with an entry note `_<Topic>.md` (reading order, a journey diagram with clickable nodes, a Practice table).
- Add a line to `index.md` under Dev, and a graph color (`organize` → New topic).
- Commit after each note or small group of notes. Push when done.
