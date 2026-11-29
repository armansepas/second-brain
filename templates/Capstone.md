---
type: capstone
status: draft
sources: []
topics: []           # the topic(s) this project uses, e.g. ["[[_TanStack Form|TanStack Form]]"]
uses: []             # supporting tools, e.g. ["[[_Zod|Zod]]"]
created: {{date}}
updated: {{date}}
verified:
review_after:
generated_by:         # "<model id> · <effort> · <harness>", see AGENTS.md
levels: []           # e.g. [junior, mid, senior]; tag higher pieces inline with #level/mid, #level/senior
aliases: []
tags: [capstone]
---

# {{title}}

%% Ballpark, not a form. Keep the core sections. Optional ones go in only if they earn their place. Add new sections the content needs, reusing existing section names when one fits. Size the note to the concept: tiny → short. %%

> [!abstract] What we're building
> One sentence on the app, plus one sentence on which concepts it puts together.

## The project

- **Who it's for:** …
- **What it does:** …
- **Stack:** e.g. React + Vite + TanStack Form + Zod

| Feature | Concept it uses | Learn it in |
|---|---|---|
| … | … | [[…]] |

## The finished shape

```mermaid
flowchart LR
  UI["UI"] --> F["Form logic"] --> V["Validation"] --> API["Server"]
```
*How the pieces talk to each other once everything is built.*

```text
src/
├─ …            # what lives here
└─ …
```

| File | Its job | Why it lives there |
|---|---|---|
| `src/…` | … | … |

## The build, as a story

Each chapter follows the same beat: **we want → first idea → why it breaks → what we do instead → the file**.

### Chapter 1: <goal>

- **We want:** …
- **First idea:** …
- **Why it breaks:** …
- **So instead:** …

**Create `src/path/file.ts`:** what it holds, and why it lives there.
```ts
// every non-obvious line commented: what it does, and why
```

**Now we have:** what works at this point, and how to check it.

### Chapter 2: <goal>

…

(Add a `sequenceDiagram` when the runtime flow changes, e.g. what happens on submit.)

> [!example]- Full code: `src/path/file.ts`
> ```ts
> // the complete file
> ```

## Run it

```bash
npm i
npm run dev
```
**You should see:** …

## Mistakes we avoided
%% optional %%

| Tempting shortcut | Where it would have bitten us | Chapter |
|---|---|---|
| … | … | 2 |

## What we'd do next
%% optional %%

- tests, accessibility, scaling: one line each

## Check yourself
%% optional %%

> [!question]- Why did we … instead of …?
> …

## Related

[[…]] · [[…]]

[^1]: [[src …]]: page or section
