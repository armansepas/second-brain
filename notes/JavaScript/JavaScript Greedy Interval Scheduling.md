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

# JavaScript Greedy Interval Scheduling

> [!abstract] Job feed
> Schedule the largest number of nonoverlapping interviews in one room. Each valid interval has a finite start strictly before its finish. Touching endpoints are allowed.

## Design and behavior

**What objective does earliest-finish interval scheduling optimize?** Maximize the number of compatible intervals. Every interval contributes one regardless of duration or value.

Sort by finish time. Accept the next interval if its start is at least the previous accepted finish. Earliest start can be fooled by one long interview covering many short ones.

**Exchange proof.** Replace the first interval of an optimal nonempty plan with the earliest finisher. It ends no later, so the rest still fits and the count is unchanged. Apply the same argument to the remaining compatible suffix. Each selection removes at least one candidate. Sorting dominates under an O(n log n) comparison sort. The scan is linear and this version copies the input.[^lab]

### Why accept equality at the boundary? #level/mid

The slots are half-open. An interview ending at noon releases the room for another starting at noon.[^lab]

```mermaid
flowchart LR
  A["Interview slots"] --> B["Earliest finish"] --> C["Maximum count"]
```
*Interview slots → Earliest finish → Maximum count in the example below.*[^lab]

Use `src/schedule.mjs` for this isolated job-feed exercise. Run `node src/schedule.mjs`.

```js
import assert from "node:assert/strict"
/** @param {number[][]} slots */
function plan(slots) {
  let end=-Infinity
  const out=[]
  for (const slot of slots.toSorted((a,b)=>a[1]-b[1])) {
    if (slot[0]<end) continue // half-open intervals
    out.push(slot); end=slot[1]
  }
  return out
}
assert.deepEqual(plan([[0,6],[1,2],[2,4],[4,5]]),[[1,2],[2,4],[4,5]])
assert.deepEqual(plan([]),[])
```

### What can break #level/senior

**Why can the earliest finishing interview replace the first one in an optimal schedule?** Some optimal schedule starts with the greedy choice. It need not be the only optimum. Induction then handles the remainder.[^lab]

**Why does the proof fail for weighted intervals?** Replacing the first interval preserves feasibility and count but may reduce value. Weighted scheduling needs a different argument, such as an optimal-prefix recurrence.[^lab]

### Try it before reading the answer

Give the long interval a value of 100 and the others 1 each.

> [!example]- One way to check your solution
> Greedy obtains 3 instead of 100. For weighted jobs compare skipping each job with taking its value plus the best compatible prefix.

> [!ai] Verified on 2026-12-15
> The new runnable example passed on Node 26.15.0 with strict JavaScript checking in TypeScript 7.0.2. An additional check compared this implementation with a reference result on all 1,093 arrays of lengths 0 through 6 over −1, 0 and 1 mapped to positive slot lengths.

## Check yourself

> [!question]- What objective does earliest-finish interval scheduling optimize?
> Maximize the number of compatible intervals. Every interval contributes one regardless of duration or value.

> [!question]- Why can the earliest finishing interview replace the first one in an optimal schedule?
> Some optimal schedule starts with the greedy choice. It need not be the only optimum. Induction then handles the remainder.

## Related

[[_JavaScript|JavaScript]] · [[JavaScript Dynamic Programming and Edit Distance]]

[^lab]: [[src 2026-12-15 javascript language and runtimes]] · [[src 2026-12-15 javascript algorithms]] — Algorithms · exchange argument applied to MIT 6.006 lecture 1 proof criteria. The job-feed constraints and exercises are teaching examples.

> [!lesson-nav] JavaScript · 45 of 62
> [[JavaScript Dynamic Programming and Edit Distance|← Previous]] · [[_JavaScript|Topic map]] · [[JavaScript Lodash and Native Utilities|Next → Lodash and Native Utilities]]
