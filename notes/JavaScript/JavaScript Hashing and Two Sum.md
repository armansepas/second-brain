---
type: concept
status: draft
sources: ["[[src 2026-12-15 javascript language and runtimes]]", "[[src 2026-12-15 javascript algorithms]]"]
created: 2026-12-15
updated: 2026-12-15
verified:
review_after: 2027-06-15
generated_by: "gpt-6.3-astra · medium · Codex (T3 Code)"
levels: [junior, mid, senior]
aliases: []
tags: [javascript, enriched, concept]
---

# JavaScript Hashing and Two Sum

> [!abstract] Job feed
> Find two distinct job scores that exactly fill a promotion budget. Return positions so repeated values remain distinguishable.

## Design and behavior

**In two-sum, what value should you look up for each score?** For a target t and value x the partner must equal t minus x. Indexing earlier values replaces a nested search.

**Invariant.** Before position i the map holds one earlier index for every value seen. A match for target minus the current value yields a legal pair. Insert only after checking, so a row cannot match itself.

**Completeness.** If a valid pair exists, its earlier value is present by the later position. Returning another pair first also satisfies the contract. The finite scan ends after n elements. Expected O(n) time and O(n) space under the hashing assumption. Use safe integer arithmetic including the subtraction.[^lab]

### For two-sum with target 8 and one 4, why check before inserting? #level/mid

A half-target value would otherwise find itself. A second copy is a valid distinct partner.[^lab]

```mermaid
flowchart LR
  A["Score"] --> B["Complement lookup"] --> C["Pair"]
```
*Score → Complement lookup → Pair in the example below.*[^lab]

Use `src/pairs.mjs` for this isolated job-feed exercise. Run `node src/pairs.mjs`.

```js
import assert from "node:assert/strict"
/** @param {number[]} xs @param {number} target */
function pair(xs,target) {
  const seen=new Map()
  for (const [i,x] of xs.entries()) {
    const j=seen.get(target-x)
    if (j!==undefined) return [j,i] // index zero is valid
    if (!seen.has(x)) seen.set(x,i)
  }
  return null
}
assert.deepEqual(pair([4,4],8),[0,1])
assert.equal(pair([4],8),null)
```

### What can break #level/senior

**Why can a successful lookup still fail a truthiness check?** Index zero is falsy. Compare with undefined when indices are the only stored values or check has separately.[^lab]

**When would you solve two-sum with sorted values instead of a Map?** A sorted input allows two inward pointers with constant extra scan space. Sorting first costs additional work and original indices must travel with values if required.[^lab]

### Try it before reading the answer

Return every pair. What happens with n equal values?

> [!example]- One way to check your solution
> Store lists of earlier positions. When twice the repeated value equals the target, emit n(n−1)/2 pairs. Include output size in the bound.

> [!ai] Verified on 2026-12-15
> The new runnable example passed on Node 26.15.0 with strict JavaScript checking in TypeScript 7.0.2. An additional check compared this implementation with a reference result on all 1,093 arrays of lengths 0 through 6 over −1, 0 and 1.

## Check yourself

> [!question]- In two-sum, what value should you look up for each score?
> For a target t and value x the partner must equal t minus x. Indexing earlier values replaces a nested search.

> [!question]- Why can a successful lookup still fail a truthiness check?
> Index zero is falsy. Compare with undefined when indices are the only stored values or check has separately.

## Related

[[_JavaScript|JavaScript]] · [[JavaScript Complexity and Correctness Proofs]]

[^lab]: [[src 2026-12-15 javascript language and runtimes]] · [[src 2026-12-15 javascript algorithms]] — Algorithms · MIT 6.006 lecture 4 and [[Programming Fundamentals Hash Maps and Sets]]. The job-feed constraints and exercises are teaching examples.

> [!lesson-nav] JavaScript · 34 of 62
> [[JavaScript Complexity and Correctness Proofs|← Previous]] · [[_JavaScript|Topic map]] · [[JavaScript Two Pointers and Sliding Windows|Next → Two Pointers and Sliding Windows]]
