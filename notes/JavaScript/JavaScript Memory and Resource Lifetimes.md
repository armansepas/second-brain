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

# JavaScript Memory and Resource Lifetimes

> [!abstract] Job feed
> A feed accumulates old jobs after navigation. Find the reference that still owns the data before choosing a weaker collection.

## Design and behavior

**Can a cycle be collected?** Reachability matters. A cycle with no path from a live root can be reclaimed.

Garbage collection can reclaim unreachable cycles. A reachable Map, timer or subscription can keep a whole graph alive. Compare heap snapshots after repeating the same mount and close sequence. Inspect retaining paths from persistent roots.

WeakMap ties metadata to the key’s lifetime. WeakSet tracks membership. WeakRef.deref may return undefined. FinalizationRegistry callbacks are optional cleanup notifications with unpredictable timing. Use explicit disposal for correctness.[^lab]

### Why can’t you count WeakMap entries? #level/mid

Enumeration would expose garbage collection timing. Use a normal Map with explicit eviction when counts matter.[^lab]

```mermaid
flowchart LR
  A["Open tab"] --> B["Retained reference"] --> C["Release"]
```
*Open tab → Retained reference → Release in the example below.*[^lab]

Use `src/memory.mjs` for this isolated job-feed exercise. Run `node src/memory.mjs`.

```js
import assert from "node:assert/strict"
const labels = new WeakMap()
const active = new Set()
function attach(row={id:"j1"}) {
  labels.set(row,row.id.toUpperCase())
  active.add(row)
  return ()=>active.delete(row) // release the strong registry entry
}
const detach = attach()
assert.equal(active.size,1)
detach()
assert.equal(active.size,0)
```

### What can break #level/senior

**Will weak metadata fix a leaking listener?** A separate strong path through the listener can keep the key alive. Remove the registration and release the cleanup handle.[^lab]

**Why avoid relying on finalizers for shutdown?** Finalization may be delayed or never occur. Release deterministic resources in finally, using or an explicit close operation.[^lab]

### Try it before reading the answer

Does this test prove memory was reclaimed?

> [!example]- One way to check your solution
> No. It checks ownership only. The detach function itself captures the row while retained. Drop the cleanup handle too.

> [!ai] Verified on 2026-12-15
> The new runnable example passed on Node 26.15.0 with strict JavaScript checking in TypeScript 7.0.2. Browser support comes from documentation.

## Check yourself

> [!question]- Can a cycle be collected?
> Reachability matters. A cycle with no path from a live root can be reclaimed.

> [!question]- Will weak metadata fix a leaking listener?
> A separate strong path through the listener can keep the key alive. Remove the registration and release the cleanup handle.

## Related

[[_JavaScript|JavaScript]] · [[JavaScript Binary Data and Typed Arrays]]

[^lab]: [[src 2026-12-15 javascript language and runtimes]] — MDN memory management, WeakMap, WeakRef and FinalizationRegistry. The job-feed constraints and exercises are teaching examples.

> [!lesson-nav] JavaScript · 29 of 62
> [[JavaScript Retry and Cancellation Policy|← Previous]] · [[_JavaScript|Topic map]] · [[JavaScript Workers and Shared Memory|Next → Workers and Shared Memory]]
