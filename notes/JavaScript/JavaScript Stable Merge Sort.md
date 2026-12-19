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

# JavaScript Stable Merge Sort

> [!abstract] Job feed
> Merge sorted job pages while keeping earlier arrivals first when scores tie. Implement sorting by recursively producing the two sorted inputs.

## Design and behavior

**What is stability?** Equal comparison keys retain their input order. Check the identities of tied records to observe it.

**Induction.** Empty and singleton lists are sorted. Smaller recursive calls return sorted permutations. The smallest remaining element must be one of the two heads. Emit it and advance only its cursor. No element is lost, duplicated or emitted out of order.

Choosing the left head on equality preserves cross-half order. Each merge costs linear time. Balanced halves give logarithmically many levels and Θ(n log n) work. This implementation allocates Θ(n log n) item slots cumulatively, with O(n) live auxiliary items under ordinary reclamation and O(log n) stack depth.[^lab]

### Why use cursors instead of repeated shift? #level/mid

A cursor advances without asking the array to move its remaining indexed properties. Repeated front deletions can undermine linear merging.[^lab]

```mermaid
flowchart LR
  A["Sorted pages"] --> B["Compare heads"] --> C["Stable feed"]
```
*Sorted pages → Compare heads → Stable feed in the example below.*[^lab]

Use `src/merge.mjs` for this isolated job-feed exercise. Run `node src/merge.mjs`.

```js
import assert from "node:assert/strict"
/** @param {{s:number,id:string}[]} xs @returns {{s:number,id:string}[]} */
function sortRows(xs) {
  if (xs.length<2) return xs.slice()
  const m=Math.floor(xs.length/2)
  const a=sortRows(xs.slice(0,m)), b=sortRows(xs.slice(m))
  let i=0,j=0
  const out=[]
  while (i<a.length && j<b.length)
    out.push(a[i].s<=b[j].s?a[i++]:b[j++]) // left wins ties
  return out.concat(a.slice(i),b.slice(j))
}
const rows=[{s:2,id:"a"},{s:1,id:"b"},{s:2,id:"c"}]
assert.deepEqual(sortRows(rows).map(x=>x.id),["b","a","c"])
```

### What can break #level/senior

**When is the native sort preferable?** For ordinary in-memory work use a consistent comparator and native stable sort or toSorted. The standard does not prescribe a particular sorting algorithm or complexity.[^lab]

**How does quicksort differ in the worst case?** A repeatedly extreme pivot gives partitions of sizes zero and n−1, producing quadratic work. Balanced merge sort keeps its split independent of input order.[^lab]

### Try it before reading the answer

Change <= to < and rerun the tagged example.

> [!example]- One way to check your solution
> The two equal scores reverse across the split. A values-only assertion misses the stability regression.

> [!ai] Verified on 2026-12-15
> The new runnable example passed on Node 26.15.0 with strict JavaScript checking in TypeScript 7.0.2. An additional check compared this implementation with a reference result on all 1,093 arrays of lengths 0 through 6 over −1, 0 and 1.

## Check yourself

> [!question]- What is stability?
> Equal comparison keys retain their input order. Check the identities of tied records to observe it.

> [!question]- When is the native sort preferable?
> For ordinary in-memory work use a consistent comparator and native stable sort or toSorted. The standard does not prescribe a particular sorting algorithm or complexity.

## Related

[[_JavaScript|JavaScript]] · [[JavaScript Binary Search and Boundaries]]

[^lab]: [[src 2026-12-15 javascript language and runtimes]] · [[src 2026-12-15 javascript algorithms]] — Algorithms · MIT 6.006 lecture 3 and Princeton sorting tables. The job-feed constraints and exercises are teaching examples.

> [!lesson-nav] JavaScript · 37 of 62
> [[JavaScript Binary Search and Boundaries|← Previous]] · [[_JavaScript|Topic map]] · [[JavaScript Linked Lists Stacks and Queues|Next → Linked Lists Stacks and Queues]]
