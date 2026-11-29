---
type: concept
status: draft
sources: []
created: {{date}}
updated: {{date}}
verified:
review_after:
generated_by:         # "<model id> · <effort> · <harness>", see AGENTS.md
levels: []           # e.g. [junior, mid, senior]; tag higher pieces inline with #level/mid, #level/senior
aliases: []
tags: []
---

# {{title}}

%% Ballpark, not a form. Keep the core sections. Optional ones go in only if they earn their place. Add new sections the content needs, reusing existing section names when one fits. Size the note to the concept: tiny → short. %%

> [!abstract] In one breath
> What this is and why you'd care, in at most 2 sentences.

## The story

A concrete situation in 3–5 short lines: who is building what, and what hurts without this.
Reuse the topic's running example (e.g. "the signup form") so notes connect.

## The picture
%% whenever there's a flow, lifecycle, decision or structure; a truly tiny note may skip it %%

```mermaid
flowchart LR
  A["Step one"] --> B["Step two"] --> C["Result"]
```
*One line saying what to notice in the diagram.*[^1]

## How it works

### 1. First step
One or two sentences on the idea.

**Pattern:** the abstract shape
```tsx
doThing({ option })   // what this line does, and why
```

**In the signup form:** the same thing in the running example
```tsx
doThing({ option: realValue })   // why we chose this here
```

### 2. Next step
…

## Use it when / skip it when
%% optional %%

| Use it when | Skip it when |
|---|---|
| … | … |

## Real implementation
%% optional %%

> [!example]- `src/path/file.tsx`: what this file does
> ```tsx
> // the full, working code, collapsed so it doesn't wall the page
> ```

## Gotchas
%% optional %%

> [!warning] Short name of the trap
> What happens, then the fix, in one or two lines.

## Check yourself

> [!question]- A question that tests the core idea?
> The answer, in 1–3 lines.

## Related

[[…]] · [[…]]

[^1]: [[src …]]: page or section
