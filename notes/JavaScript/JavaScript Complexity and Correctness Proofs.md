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

# JavaScript Complexity and Correctness Proofs

> [!abstract] Job feed
> Find the highest salary without sorting. A convincing answer must cover empty input, negative values and ties as well as the usual example.

## Design and behavior

**What does Big O tell you?** It bounds growth from above for sufficiently large inputs. Theta gives matching upper and lower bounds. State the input size and cost model.

**Contract.** For a dense array of finite scores return the first position of a maximum, or -1 when empty. **Invariant.** Before processing index i, best is the earliest maximum in [0,i).

**Initialization.** The empty prefix has no winner. **Preservation.** Replace the winner only on a strictly greater score. All earlier candidates are already dominated and equality preserves the earlier index. **Termination.** The unprocessed suffix shrinks by one. At length n the prefix is the whole input.

**Cost.** There are n visits, n−1 score comparisons for nonempty input and constant auxiliary storage. Every unexamined position could hide a greater score. That lower bound makes the scan asymptotically optimal.[^lab]

### Why is zero an unsafe initial maximum for a list of scores? #level/mid

When every score is negative, zero beats every real candidate. Use a sentinel index or initialize from a validated first element.[^lab]

```mermaid
flowchart LR
  A["Prefix"] --> B["Maintain best"] --> C["Maximum"]
```
*Prefix → Maintain best → Maximum in the example below.*[^lab]

Use `src/proof.mjs` for this isolated job-feed exercise. Run `node src/proof.mjs`.

```js
import assert from "node:assert/strict"
/** @param {number[]} scores */
function bestIndex(scores){
  let best=-1
  for (let i=0;i<scores.length;i++)
    if (best<0 || scores[i]>scores[best]) best=i
  return best
}
assert.equal(bestIndex([]),-1)
assert.equal(bestIndex([-8,-2,-2]),1) // earliest tie
```

### What can break #level/senior

**How do you prove a loop correct?** State what must hold at each iteration, establish it initially, preserve it through a step, and connect the exit condition to the result. Prove progress separately.[^lab]

**How can a resize be linear yet append amortized constant?** With geometric growth, copies across capacities 1, 2, 4 through n sum to less than twice the final capacity. Divide total work across appends. This models dynamic arrays, not a mandated JS growth strategy.[^lab]

### Try it before reading the answer

Change the contract to return the last maximum.

> [!example]- One way to check your solution
> Replace > with >=. The preserved statement must now say latest maximum. The tied negative fixture should return 2.

> [!ai] Verified on 2026-12-15
> The new runnable example passed on Node 26.15.0 with strict JavaScript checking in TypeScript 7.0.2. An additional check compared this implementation with a reference result on all 1,093 arrays of lengths 0 through 6 over −1, 0 and 1.

## Check yourself

> [!question]- What does Big O tell you?
> It bounds growth from above for sufficiently large inputs. Theta gives matching upper and lower bounds. State the input size and cost model.

> [!question]- How do you prove a loop correct?
> State what must hold at each iteration, establish it initially, preserve it through a step, and connect the exit condition to the result. Prove progress separately.

## Related

[[_JavaScript|JavaScript]] · [[JavaScript Designing Testable Modules]]

[^lab]: [[src 2026-12-15 javascript language and runtimes]] · [[src 2026-12-15 javascript algorithms]] — Algorithms · MIT 6.006 lectures 1–2 and [[Programming Fundamentals Big-O and Complexity]]. The job-feed constraints and exercises are teaching examples.

> [!lesson-nav] JavaScript · 33 of 62
> [[JavaScript Designing Testable Modules|← Previous]] · [[_JavaScript|Topic map]] · [[JavaScript Hashing and Two Sum|Next → Hashing and Two Sum]]
