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

# JavaScript Heaps and Top K

> [!abstract] Job feed
> Show the three highest scores from a stream without sorting every job. Keep the weakest retained candidate at the root.

## Design and behavior

**Why a min heap for the largest scores?** The smallest retained score is the admission threshold. Inspecting the root immediately tells whether a new candidate can improve the set.

In a zero-based binary heap the parent is floor((i−1)/2) and the children are 2i+1 and 2i+2. In a min heap no child is smaller than its parent. Append and sift up while filling. Replace the minimum and sift down through the smaller child when a better score arrives.

**Proof.** Once full, every excluded score is at most the heap minimum. Rejecting a lower score preserves that condition. Replacing the minimum by a larger score cannot lower the new threshold. By induction the heap holds the best k seen. O(n log(k+1)) work for k≥1 and O(k) storage. Final ordered display adds O(k log k) using a comparison sort with that bound.[^lab]

### Is the heap array sorted? #level/mid

Only parent-child order is guaranteed. Siblings and other subtrees need not be globally ordered.[^lab]

```mermaid
flowchart LR
  A["Stream"] --> B["Min heap"] --> C["Best k scores"]
```
*Stream → Min heap → Best k scores in the example below.*[^lab]

Use `src/heap.mjs` for this isolated job-feed exercise. Run `node src/heap.mjs`.

> [!example]- Full implementation and assertions
> ```js
> import assert from "node:assert/strict"
> /** @param {number[]} xs @param {number} k */
> function top(xs,k) {
>   if (!Number.isSafeInteger(k)||k<0) throw new RangeError()
>   if (!k) return []
>   /** @type {number[]} */ const h=[]
>   for (const x of xs) {
>     if (h.length<k) {
>       let i=h.push(x)-1
>       while (i>0) {
>         const p=Math.floor((i-1)/2)
>         if (h[p]<=x) break
>         h[i]=h[p]; i=p
>       }
>       h[i]=x
>     } else if (x>h[0]) {
>       let i=0
>       while (2*i+1<k) {
>         let c=2*i+1
>         if (c+1<k && h[c+1]<h[c]) c++
>         if (h[c]>=x) break
>         h[i]=h[c]; i=c
>       }
>       h[i]=x
>     }
>   }
>   return h.sort((a,b)=>b-a)
> }
> for (let k=0;k<8;k++) {
>   const xs=[3,1,3,8,2,9]
>   assert.deepEqual(top(xs,k),xs.toSorted((a,b)=>b-a).slice(0,k))
> }
> ```

### What can break #level/senior

**Why descend toward the smaller child?** Moving the larger child up can leave a smaller sibling below it, violating the minimum invariant.[^lab]

**When is a heap unnecessary?** For k equal to one a running maximum suffices. When k approaches n and ordered output is required, a full sort can be simpler with similar asymptotic work.[^lab]

### Try it before reading the answer

Keep the highest scores with earliest arrival winning ties.

> [!example]- One way to check your solution
> Compare records by score then reverse arrival index for the minimum. The later tied record is weaker and should be evicted first.

> [!ai] Verified on 2026-12-15
> The new runnable example passed on Node 26.15.0 with strict JavaScript checking in TypeScript 7.0.2. An additional check compared this implementation with a reference result on all 1,093 arrays of lengths 0 through 6 over −1, 0 and 1.

## Check yourself

> [!question]- Why a min heap for the largest scores?
> The smallest retained score is the admission threshold. Inspecting the root immediately tells whether a new candidate can improve the set.

> [!question]- Why descend toward the smaller child?
> Moving the larger child up can leave a smaller sibling below it, violating the minimum invariant.

## Related

[[_JavaScript|JavaScript]] · [[JavaScript Linked Lists Stacks and Queues]]

[^lab]: [[src 2026-12-15 javascript language and runtimes]] · [[src 2026-12-15 javascript algorithms]] — Algorithms · MIT 6.006 lecture 8 and [[Programming Fundamentals Trees, Heaps and Tries]]. The job-feed constraints and exercises are teaching examples.

> [!lesson-nav] JavaScript · 39 of 62
> [[JavaScript Linked Lists Stacks and Queues|← Previous]] · [[_JavaScript|Topic map]] · [[JavaScript Search Trees and Tries|Next → Search Trees and Tries]]
