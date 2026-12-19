---
name: practice
description: Create practice notes for a topic. A scenario is a realistic problem or interview question worked through as a full chain of thought (options, reasoning, step-by-step build, bad practices). A capstone is a whole real-world project built as a story. Use when the user asks for a scenario, interview question, worked problem, exercise, "how would I build/scale X with Y", or a capstone project.
---

# Practice

Follow `AGENTS.md` (trust, git) and the writing rules in the `lesson` skill (load it too). Pull first, commit after each finished note, and push when done.

Lessons teach *what* a tool does. Practice teaches *how to think* with it.

- **Scenario** (`type: scenario`, `templates/Scenario.md`): one realistic problem, like an interview question or a work task ("imagine… now you're asked to scale it").
  The chain of thought: situation → the options (including ones outside the topic) → reasoning → build → a 30-second answer. Depth scales with the problem; questions to ask, a plan, bad practices and follow-ups appear when they add something.
- **Capstone** (`type: capstone`, `templates/Capstone.md`): one real project using the whole topic, told as a story.
  Each chapter: we want → first idea → why it breaks → what we do instead → the exact file, with commented code.
- **Where:** in the topic's folder, named `<Topic> Scenario - <Problem>.md` or `<Topic> Capstone - <Project>.md`, and listed under "Practice" in the entry note.
- **Levels:** set `levels` and tag pieces inline as in the `lesson` skill. `level` stays the question's difficulty.
- **Reasoning is yours.** It's practice, so no `[!ai]` box around every opinion. Facts and APIs still need citations from the topic's sources.
- **Folder trees** may be `text` code blocks. Every file in a tree also gets a row in the "file · job · why there" table.

## 1. Know what you're working with

- Read the topic's entry note and its lessons. A practice note **applies** what the vault teaches. If the build needs a concept the lessons don't cover, say so, and suggest ingesting it first.
- Check `index.md` for topics the supporting tools already have.

## 2. Grill if it's vague

Use `grill-me` when any of these is unclear: which topic, scenario vs capstone, the kind of problem (interview question, work task, explaining a concept), level (junior, mid or senior), or the stack.
If it's clear, state your assumptions in one line and go.

## 3. Pick a good problem

A good scenario:
- is something a real team or interviewer would ask, set in a concrete product ("a job board with 20 forms", not "a form");
- has **at least one strong alternative** to the topic's approach, so choosing actually takes reasoning;
- exercises 2–4 of the topic's concepts, not all of them (that's the capstone's job);
- has a result you can check.

A good capstone: a small but real app whose features map one-to-one onto the topic's concepts. Each concept appears at least once, and nothing is there just for show.

## 4. Write it

- Start from `templates/Scenario.md` or `templates/Capstone.md` as a **ballpark**. Keep the core sections, include optional ones only when they earn their place, and add sections the problem needs (see "Shape" in the `lesson` skill). Size the note to the problem: a simple question gets a short note.
- Options: name the honest strengths of the losing options too. The point is to learn the trade-off, not to sell the topic.
- Thinking: one decision per line, **observation → consequence → decision**.
- Build: every step names its file and why the file lives there. Show a Pattern snippet, then the real snippet, both commented. Collapse full files.
- Bad practices (when included): ideally one code mistake and one structure or folder mistake.
- Supporting tools: realistic use, one-line explanation, listed in `uses`. Link a topic, or write *no topic yet*.

## 5. Verify

- **Code:** put it in a scratch project with the real packages, type-check it (`tsc --strict`), and run it if you can (e.g. jsdom, or a quick script).
  Write what was verified, with versions, in a `[!ai]` "Verified" callout. If something couldn't be verified, say exactly what.
- **Diagrams:** run `node .agents/tools/mermaid-check/check.mjs "<file>"`.
- **Links:** every `[[link]]` resolves.

## 6. Wire it up and ask

Follow the lesson skill’s **Reading journey** steps. Place scenarios and capstones after the lessons in Practice order and before the interview bank.

1. Add the note to the entry note's **Practice** table. Append to `log.md`. Commit (`feat(<topic>): add scenario <problem>`) and push.
2. If supporting tools have *no topic yet*, ask once, with options: "This used Zod. Want a Zod topic?"
3. If the note depends equally on two or more topics, suggest an integration folder, and only create it on a yes.
