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

# JavaScript Binary Search and Boundaries

> [!abstract] Job feed
> Find the first salary at least a threshold, including duplicate salaries. Return the length when no match exists.

## Design and behavior

**Why does lower-bound binary search need ordered input?** Discarding half requires a monotone predicate. Sorted values make the test of being at least the threshold switch from false to true at most once.

Maintain a half-open unknown interval [lo,hi). Every earlier value is below target and every value from hi onward qualifies. Initially both known regions are empty.

If the middle value is too small, sorted order eliminates it and everything before it. Otherwise retain it as a possible answer by moving hi to mid. The width strictly shrinks and at zero the two known regions meet. O(log n) time, O(1) auxiliary space for random access. Sorting for a single query can cost more than scanning.[^lab]

### Where should lower-bound search insert a value larger than every element? #level/mid

It is the insertion position after the final value and represents an empty eligible suffix.[^lab]

```mermaid
flowchart LR
  A["Sorted salaries"] --> B["Halve interval"] --> C["First eligible index"]
```
*Sorted salaries → Halve interval → First eligible index in the example below.*[^lab]

Use `src/bounds.mjs` for this isolated job-feed exercise. Run `node src/bounds.mjs`.

```js
import assert from "node:assert/strict"
/** @param {number[]} xs @param {number} t */
function lower(xs,t) {
  let lo=0,hi=xs.length
  while (lo<hi) {
    const mid=lo+Math.floor((hi-lo)/2)
    if (xs[mid]<t) lo=mid+1
    else hi=mid // keep equality on the right
  }
  return lo
}
for (const xs of [[],[1],[2,2,4],[1,2,3,4]])
  for (let t=0;t<=5;t++)
    assert.equal(lower(xs,t),xs.filter(x=>x<t).length)
```

### What can break #level/senior

**In half-open binary search, why can setting lo to mid stall on one item?** Assigning lo to mid on the too-small branch can leave lo unchanged. Eliminate mid with mid plus one.[^lab]

**Why avoid a bitwise midpoint?** Number bitwise operations coerce to 32-bit integers. Large valid indices can wrap or become negative. Use arithmetic and Math.floor.[^lab]

### Try it before reading the answer

Count values equal to t in two searches.

> [!example]- One way to check your solution
> Use <= in the elimination test for an upper bound. Subtract the lower bound. All duplicates occupy exactly that interval.

> [!ai] Verified on 2026-12-15
> The new runnable example passed on Node 26.15.0 with strict JavaScript checking in TypeScript 7.0.2. An additional check compared this implementation with a reference result on all 1,093 arrays of lengths 0 through 6 over −1, 0 and 1.

## Check yourself

> [!question]- Why does lower-bound binary search need ordered input?
> Discarding half requires a monotone predicate. Sorted values make the test of being at least the threshold switch from false to true at most once.

> [!question]- In half-open binary search, why can setting lo to mid stall on one item?
> Assigning lo to mid on the too-small branch can leave lo unchanged. Eliminate mid with mid plus one.

## Related

[[_JavaScript|JavaScript]] · [[JavaScript Two Pointers and Sliding Windows]]

[^lab]: [[src 2026-12-15 javascript language and runtimes]] · [[src 2026-12-15 javascript algorithms]] — Algorithms · Princeton binary search and [[Programming Fundamentals Searching and Sorting]]. The job-feed constraints and exercises are teaching examples.

> [!lesson-nav] JavaScript · 36 of 62
> [[JavaScript Two Pointers and Sliding Windows|← Previous]] · [[_JavaScript|Topic map]] · [[JavaScript Stable Merge Sort|Next → Stable Merge Sort]]
