---
type: concept
status: draft
sources: ["[[src 2026-12-16 typescript language and compiler]]"]
created: 2026-12-16
updated: 2026-12-16
verified:
review_after: 2027-06-16
generated_by: "gpt-6.3-astra · medium · Codex (T3 Code)"
levels: [junior, mid, senior]
aliases: []
tags: [typescript, enriched, concept]
---

# TypeScript Template Literal Types

> [!abstract] Job Board
> A subscriber to titleChanged needs a string. A subscriber to viewsChanged needs a number. Handwritten pairs can drift when the job model changes.[^dec16]

## Generate events from field names

Interpolate a string key into an event name. During inference the matching prefix can recover K, and indexed access gives Job[K]. Key remapping with as can generate equivalent handler properties. Filtering a key to never removes it.[^dec16]

#level/mid **Try it** · Predict the result, then run `job.ts` using the [[_TypeScript#Run the examples|scratch commands]].

```ts
// Keep the name and payload in one mapped type.
type Job = { title: string; views: number };
type Handlers = {
  [K in keyof Job as `on${Capitalize<K>}Changed`]: (v: Job[K]) => string
};
const ui: Handlers = {
  onTitleChanged: s => s.trim(), onViewsChanged: n => n.toFixed()
};
console.log(ui.onTitleChanged(" QA "), ui.onViewsChanged(12));
```

**Result** · The generated properties accept different payload types. A numeric or symbol key would need a separate policy such as restricting K to string keys.[^dec16]

#level/senior Each union placeholder multiplies the possible strings. Prefer pre-generated names or a checked runtime parser when combinations grow large. A template type checks compatible inputs at compile time. It cannot inspect a WebSocket message by itself.[^dec16]

> [!ai] Verified on 2026-12-16
> TypeScript 7.0.2 with strict checks and Node 24.22.3. Observed output was `QA 12`.

## Check yourself

> [!question]- How is the payload type tied to each generated name?
> Retain the original key K during remapping and use Job[K] for the parameter.

> [!question]- Why can a giant event union hurt the developer experience?
> The checker must represent many combinations. Generate the finite set ahead of time or validate dynamic names at runtime.

## Related

[[TypeScript Mapped and Conditional Types]] · [[_TypeScript|TypeScript learning path]]

[^dec16]: [[src 2026-12-16 typescript language and compiler]] · Microsoft TypeScript documentation, checked 2026-12-16.

> [!lesson-nav] TypeScript · 14 of 30
> [[TypeScript Mapped and Conditional Types|← Previous]] · [[_TypeScript|Topic map]] · [[TypeScript Recursive Types|Next → Recursive Types]]
