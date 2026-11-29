---
type: scenario
status: draft
sources: []
topics: []           # the topic(s) this practices, e.g. ["[[_TanStack Form|TanStack Form]]"]
uses: []             # supporting tools, e.g. ["[[_Zod|Zod]]"], or "zod (no topic yet)"
level: mid           # junior | mid | senior: how hard the question is
created: {{date}}
updated: {{date}}
verified:
review_after:
generated_by:         # "<model id> · <effort> · <harness>", see AGENTS.md
levels: []           # e.g. [junior, mid, senior]; tag higher pieces inline with #level/mid, #level/senior
aliases: []
tags: [scenario]
---

# {{title}}

%% Ballpark, not a form. Keep the core sections. Optional ones go in only if they earn their place. Add new sections the content needs, reusing existing section names when one fits. Size the note to the concept: tiny → short. %%

> [!abstract] In one breath
> What you're asked to do, and which concept it trains. One or two sentences.

## The situation

> [!quote] The ask
> "Imagine … It works today because … but now … How would you …?"
> *(Written the way an interviewer or a lead would say it.)*

- **What exists today:** stack, size, how it's built now
- **What "done" means:** a result you could check (e.g. "a new form in under 30 lines")
- **Constraints:** time, team, performance, compatibility

## Questions to ask first
%% optional %%

Good engineers clarify before designing. These are the questions, with the answers we assume.

| Question | Why it matters | We assume |
|---|---|---|
| … | … | … |

## The options

```mermaid
flowchart TD
  P["The problem"] --> A["Option A"]
  P --> B["Option B"]
  P --> C["Option C: the topic's approach"]
```
*Every option that could reasonably solve it, not only the one this topic teaches.*

| Option | How it works (1 line) | Good at | Breaks when | Verdict |
|---|---|---|---|---|
| A · … | … | … | … | ✗ |
| B · … | … | … | … | ✗ |
| C · … | … | … | … | ✓ chosen |

**Why C:** 2–3 bullets, each tied to a constraint from "The situation".

## Thinking it through

The train of thought, one decision per line: **observation → consequence → decision**.

1. **We notice** … **which means** … **so we** …
2. **If we did** … **it would break** … **so instead** …
3. …

## The plan
%% optional %%

```mermaid
flowchart LR
  S1["Step 1: …"] --> S2["Step 2: …"] --> S3["Step 3: …"]
```
*The build order, and why it's this order.*

**Where the code goes:**

```text
src/
├─ …            # what lives here, and why
└─ …
```

| File | Its job | Why it lives there |
|---|---|---|
| `src/…` | … | … |

## Build it, step by step

### Step 1: <what this step adds> · `src/path/file.ts`

**Why this step:** one line.

**Pattern:** the general shape
```ts
// what this line does, and why
```

**Here:** the real code for this scenario
```ts
// every non-obvious line commented
```

**Check:** how you know it works (what to run, what you should see).

### Step 2: … · `src/…`

(Add a `sequenceDiagram` when the runtime flow changes: who calls what, and when.)

> [!example]- Full code: `src/path/file.ts`
> ```ts
> // the complete file, collapsed
> ```

## Bad practices
%% optional %%

| ✗ Don't | Why it hurts | ✓ Do instead |
|---|---|---|
| code mistake … | … | … |
| folder mistake (e.g. schema inside the component file) … | … | … |

> [!warning]- The bad version, for contrast
> ```ts
> // what not to do, and the exact line where it goes wrong
> ```

## Supporting tools used
%% optional %%

Tools that make the example realistic, even though they aren't the topic. Each gets one line, never a lesson.

| Tool | What it does here | Learn it |
|---|---|---|
| … | … | [[…]] or *no topic yet* |

## If they push further
%% optional %%

> [!question]- "What if … grows 10×?"
> The answer, in 2–4 lines.

> [!question]- "What would you test?"
> …

## Say it in 30 seconds

> [!success] The answer, interview-ready
> The whole reasoning in 3–5 lines: the problem → the options → the choice → how it's built.

## Suggestion
%% optional %%

> [!tip]- Integration folder?
> This scenario leans on [[…]] and [[…]] equally. Consider `notes/<A> with <B>/` to hold the practice that needs both.

## Related

[[…]] · [[…]]

[^1]: [[src …]]: page or section
