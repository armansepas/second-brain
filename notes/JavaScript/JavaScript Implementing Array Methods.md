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

# JavaScript Implementing Array Methods

> [!abstract] Job feed
> An import has gaps. Implement the traversal before trusting a one-liner to compute totals.

## Design and behavior

**What does the accumulator hold in reduce?** It carries the previous result into the next callback. With no seed the first present element initializes it.

**Pattern.** Snapshot length, test presence at visit time, call the user function, then update the result. For map allocate the full length and write to the original index. For filter append matches. For reduce replace the accumulator.

The exercise models ordinary numeric arrays. The standard also handles array-like receivers, callback validation, inherited indices and, for some copying methods, subclass constructors. Use built-ins for production.[^lab]

### Does mapping a sparse array fill its holes? #level/mid

map skips absent positions and preserves holes. filter packs matches. find visits missing positions as undefined on an ordinary array.[^lab]

```mermaid
flowchart LR
  A["Snapshot length"] --> B["Skip absent positions"] --> C["Accumulator"]
```
*Snapshot length → Skip absent positions → Accumulator in the example below.*[^lab]

Use `src/fold.mjs` for this isolated job-feed exercise. Run `node src/fold.mjs`.

```js
import assert from "node:assert/strict"
/** @param {number[]} xs @param {(a:number,b:number)=>number} combine @param {number[]} seed */
function fold(xs,combine,...seed) {
  let ready = seed.length>0, acc = seed[0]
  for (let i=0,n=xs.length;i<n;i++) {
    if (!(i in xs)) continue // a hole is different from undefined
    acc = ready ? combine(acc,xs[i]) : xs[i]
    ready = true
  }
  if (!ready) throw new TypeError("Missing initial value")
  return acc
}
const xs = Array(3)
xs[2]=7
assert.equal(fold(xs,(a,b)=>a+b,2),9)
assert.throws(()=>fold([],Math.max),TypeError)
```

### What can break #level/senior

**Why distinguish reduce(fn) from reduce(fn, undefined)?** An explicitly supplied undefined is still a seed in native reduce. Omitting the argument follows a different initialization rule.[^lab]

**How does spreading the accumulator affect complexity?** Copying a growing prefix on every step copies a triangular number of elements. A locally owned output with amortized appends avoids quadratic copying.[^lab]

### Try it before reading the answer

Append a new value during the first callback. Should it count?

> [!example]- One way to check your solution
> No. The initial length bounds traversal. Delete a later occupied index before its visit and that position will be skipped.

> [!ai] Verified on 2026-12-15
> The new runnable example passed on Node 26.15.0 with strict JavaScript checking in TypeScript 7.0.2. Browser support comes from documentation.

## Check yourself

> [!question]- What does the accumulator hold in reduce?
> It carries the previous result into the next callback. With no seed the first present element initializes it.

> [!question]- Why distinguish reduce(fn) from reduce(fn, undefined)?
> An explicitly supplied undefined is still a seed in native reduce. Omitting the argument follows a different initialization rule.

## Related

[[_JavaScript|JavaScript]] · [[JavaScript Array Method Selection]]

[^lab]: [[src 2026-12-15 javascript language and runtimes]] — MDN reduce, map, filter, sparse arrays and ECMA indexed collections. The job-feed constraints and exercises are teaching examples.

> [!lesson-nav] JavaScript · 17 of 62
> [[JavaScript Implementing Map Filter and Find|← Previous]] · [[_JavaScript|Topic map]] · [[JavaScript Function Composition and Memoization|Next → Function Composition and Memoization]]
