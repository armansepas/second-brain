---
name: nerd
description: Write a nerd note, a deep dive into one subject's internals (source code, specs, design history, the things even senior engineers rarely know). Use ONLY when the human explicitly asks for a nerd note or a nerd-level deep dive on a named subject. Never start one on your own, from a curriculum run, or as a follow-up to another task.
---

# Nerd

A nerd note answers **one deep question** about how something really works inside, like "Why is `git status` fast on a 1M-file repo?" or "What does CPython's free-threaded build change in the object header?".
It's a different league from lessons: it takes real research and experiments, so it's expensive, and **only the human starts one**.

Follow `AGENTS.md` (trust, freshness, git, subagents) and the writing rules in the `lesson` skill.

## 0. Only on request

- Write a nerd note only when the human asks for one on a subject they name. "Make Git complete" or "continue the curriculum" is **not** a request.
- Never offer to "also write the nerd notes" for a whole topic. One subject per request.

## 1. Pin the question (grill)

A nerd note needs a sharp question, not a theme. If the request is a theme ("Git internals"), use `grill-me` and agree on 1 question before any research:
- what exactly they want to understand, and why (debugging something? curiosity? an interview?);
- which version or implementation (CPython vs PyPy, V8 vs JSC);
- how deep: reading the source, reproducing it, or measuring it.

## 2. Research from primary sources

Docs are rarely enough at this depth. In order of trust:
1. **The source code**, at a pinned tag or commit (link the file and line range).
2. **Specs and RFCs**, and **design documents** (PEPs, TC39 proposals, Git's `Documentation/technical/`, RFCs of the project).
3. **The people who built it:** mailing-list threads, commit messages, maintainers' talks and blog posts.
4. **Issue trackers and benchmarks**, for behaviour the docs don't state.

Fetch them into `raw/<date> <slug>-nerd/` and write one source note (`src <date> <slug> nerd.md`) with the pinned versions and the verbatim quotes and code excerpts that back the claims.

## 3. Prove it

Every key claim gets evidence you produced: a script that shows the behaviour, a benchmark with its setup, a debugger or `strace` trace, or a walk through the code path.
Record versions, machine and commands in a `[!ai]` "Verified" callout. A claim you couldn't prove is labelled as such.

## 4. Write it

- **File:** `notes/<Topic>/<Topic> Nerd - <Subject>.md`, from `templates/Nerd.md`. Frontmatter `levels: [nerd]`, `status: draft`.
- **Read first:** link the junior/mid/senior lessons it builds on, so the note can skip the basics.
- **Shape:** the question → the short answer → how it actually works (diagrams of the real data structures and code paths) → the evidence → edge cases and history (why it was designed this way, what changed between versions) → open questions.
- **Opinions** (design critiques, "this is why X is slow") go in `[!ai]` boxes or are attributed to their author.
- Same quality bar as lessons: story first, a diagram wherever there's a shape, commented code, no walls of text.

## 5. Cost

- Use the strongest model, with at most 1–2 agents (the subagent limit in `AGENTS.md`). Prefer doing it yourself.
- If the research would clearly take a large budget (many sources, long benchmarks), say so and agree on the scope with the human first.

## 6. Wire it up

1. Add the note to the entry note's **Nerd corner** table (and remove it from "Worth a nerd note someday" if it was listed there).
2. Append to `log.md`. Commit (`feat(<topic>): add nerd note <subject>`) and push.
