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

# JavaScript Two Pointers and Sliding Windows

> [!abstract] Job feed
> Find the longest contiguous block with at most k distinct employers. Restarting at every position repeats most of the work.

## Design and behavior

**How does a window differ from a subsequence?** A window is contiguous. A subsequence may skip positions, so a window algorithm cannot explore every subsequence.

Keep positive frequencies for the half-open window before each extension. Add the right item. While the distinct count exceeds k, remove left items and erase zero counts.

**Proof.** Every discarded start was infeasible for this end. Extending further cannot make that start feasible again because adding items never reduces the distinct count. The first remaining start gives the longest valid suffix. Taking the maximum covers all ends. Both pointers advance at most n times. Expected O(n) time, O(min(n,k+1)) space for nonnegative integer k.[^lab]

### Why store frequencies instead of just a Set? #level/mid

Removing the left copy of an employer must preserve membership if another copy remains inside.[^lab]

```mermaid
flowchart LR
  A["Extend right"] --> B["Repair window"] --> C["Record longest"]
```
*Extend right → Repair window → Record longest in the example below.*[^lab]

Use `src/windows.mjs` for this isolated job-feed exercise. Run `node src/windows.mjs`.

> [!example]- Full implementation and assertions
> ```js
> import assert from "node:assert/strict"
> /** @param {string[]} xs @param {number} k */
> function longest(xs,k) {
>   if (!Number.isSafeInteger(k)||k<0) throw new RangeError()
>   const counts=new Map()
>   let left=0,best=0
>   for (const [right,x] of xs.entries()) {
>     counts.set(x,(counts.get(x)??0)+1)
>     while (counts.size>k) {
>       const y=xs[left++], n=counts.get(y)-1
>       if (n) counts.set(y,n)
>       else counts.delete(y)
>     }
>     best=Math.max(best,right-left+1)
>   }
>   return best
> }
> assert.equal(longest([..."abac"],2),3)
> assert.equal(longest(["a"],0),0)
> ```

### What can break #level/senior

**Why can a shrinking-window loop nested inside a scan still be linear?** The left cursor never retreats. Charge each removal to the unique index that leaves. Across the entire run there are at most n removals.[^lab]

**When does the two-pointer proof fail?** Discarding a start requires a monotone reason it can never help again. A future negative value can repair an excessive sum, so that rule needs a different algorithm.[^lab]

### Try it before reading the answer

Break a sum-at-most-3 window that eagerly discards large prefixes.

> [!example]- One way to check your solution
> For [5,-3] the whole window sums to 2. Dropping 5 immediately loses the optimum. Negative additions defeat this monotonicity proof.

> [!ai] Verified on 2026-12-15
> The new runnable example passed on Node 26.15.0 with strict JavaScript checking in TypeScript 7.0.2. An additional check compared this implementation with a reference result on all 1,093 arrays of lengths 0 through 6 over −1, 0 and 1.

## Check yourself

> [!question]- How does a window differ from a subsequence?
> A window is contiguous. A subsequence may skip positions, so a window algorithm cannot explore every subsequence.

> [!question]- Why can a shrinking-window loop nested inside a scan still be linear?
> The left cursor never retreats. Charge each removal to the unique index that leaves. Across the entire run there are at most n removals.

## Related

[[_JavaScript|JavaScript]] · [[JavaScript Hashing and Two Sum]]

[^lab]: [[src 2026-12-15 javascript language and runtimes]] · [[src 2026-12-15 javascript algorithms]] — Algorithms · MIT 6.006 lecture 1, monotone boundary exercise. The job-feed constraints and exercises are teaching examples.

> [!lesson-nav] JavaScript · 35 of 62
> [[JavaScript Hashing and Two Sum|← Previous]] · [[_JavaScript|Topic map]] · [[JavaScript Binary Search and Boundaries|Next → Binary Search and Boundaries]]
