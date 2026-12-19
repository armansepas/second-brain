---
type: concept
status: draft
sources: ["[[src 2026-12-15 javascript language and runtimes]]"]
created: 2026-12-15
updated: 2026-12-15
verified:
review_after: 2027-06-15
generated_by: "gpt-6.3-astra · medium · Codex (T3 Code)"
levels: [junior, mid, senior]
aliases: []
tags: [javascript, enriched, concept]
---

# JavaScript Designing Testable Modules

> [!abstract] Job feed
> A ranking change currently requires a network server and a DOM test. Separate calculation from wiring so failures have a smaller search area.

## Design and behavior

**What makes a ranking function pure?** Its result depends only on its inputs and it has no externally observable side effects.

Start with a pure function for decisions. Put fetching, storage, clocks and rendering at boundaries. Inject only the dependencies that vary. Composition combines independent behaviors without forcing a subclass for every filter.

Make input ownership, order, tie-breaking and failure policy part of the API. A plain function is adequate when there is no persistent lifecycle. Use a factory for private state and a class when instances have durable invariants.[^lab]

### Where should a clock enter a scoring rule? #level/mid

Pass a fixed timestamp into the calculation. Let the caller obtain the real time once per ranking operation.[^lab]

```mermaid
flowchart LR
  A["External data"] --> B["Pure decision"] --> C["Effect"]
```
*External data → Pure decision → Effect in the example below.*[^lab]

Use `src/design.mjs` for this isolated job-feed exercise. Run `node src/design.mjs`.

```js
import assert from "node:assert/strict"
/** @param {{id:string,score:number}[]} rows */
function rank(rows) {
  return rows.toSorted((a,b)=>b.score-a.score || (a.id<b.id?-1:a.id>b.id?1:0))
}
const input=[{id:"b",score:4},{id:"a",score:4}]
assert.deepEqual(rank(input).map(x=>x.id),["a","b"])
assert.equal(input[0].id,"b") // preserve the caller's array
```

### What can break #level/senior

**Why require a tie-breaker when sort is stable?** Stability preserves incoming order among equals. Different page arrival orders can still move tied jobs. A unique secondary key makes ordering reproducible.[^lab]

**When is a new abstraction justified?** A boundary earns its cost when a real dependency varies or an invariant needs one owner. A wrapper that forwards everything can hide useful behavior without isolating change.[^lab]

### Try it before reading the answer

Change scores to include NaN.

> [!example]- One way to check your solution
> Reject invalid scores at the boundary. A comparator that produces NaN behaves like a tie and can hide bad data.

> [!ai] Verified on 2026-12-15
> The new runnable example passed on Node 26.15.0 with strict JavaScript checking in TypeScript 7.0.2. Browser support comes from documentation.

## Check yourself

> [!question]- What makes a ranking function pure?
> Its result depends only on its inputs and it has no externally observable side effects.

> [!question]- Why require a tie-breaker when sort is stable?
> Stability preserves incoming order among equals. Different page arrival orders can still move tied jobs. A unique secondary key makes ordering reproducible.

## Related

[[_JavaScript|JavaScript]] · [[JavaScript Retry and Cancellation Policy]]

[^lab]: [[src 2026-12-15 javascript language and runtimes]] — MDN closures, modules and object immutability. The job-feed constraints and exercises are teaching examples.

> [!lesson-nav] JavaScript · 32 of 62
> [[JavaScript Measuring Performance|← Previous]] · [[_JavaScript|Topic map]] · [[JavaScript Complexity and Correctness Proofs|Next → Complexity and Correctness Proofs]]
