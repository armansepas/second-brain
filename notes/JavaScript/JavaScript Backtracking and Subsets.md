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

# JavaScript Backtracking and Subsets

> [!abstract] Job feed
> Enumerate all shortlists of exactly k jobs. Generating all permutations creates duplicate groups when order has no meaning.

## Design and behavior

**Why pop a candidate when backtracking over shortlists?** The next sibling branch must start with exactly the parent’s prefix. A matching pop restores that invariant.

Maintain selected positions in increasing order. Each recursive call fixes the next eligible position. Choose it, recurse and undo the choice. Stop when the selection is full or too few positions remain.

**Proof.** Every valid combination has one first position. Its suffix is generated exactly once by induction from later positions. The starting cursor increases, so recursion terminates. For 1≤k≤n the copied outputs alone need Θ(k times C(n,k)) slots. Working state excluding results uses O(k) space.[^lab]

### Why recurse from i plus one when enumerating combinations? #level/mid

Later positions prevent both reusing the current item and generating the same positions in another order.[^lab]

```mermaid
flowchart LR
  A["Candidate"] --> B["Choose or skip"] --> C["Valid shortlist"]
```
*Candidate → Choose or skip → Valid shortlist in the example below.*[^lab]

Use `src/subsets.mjs` for this isolated job-feed exercise. Run `node src/subsets.mjs`.

> [!example]- Full implementation and assertions
> ```js
> import assert from "node:assert/strict"
> /** @param {string[]} xs @param {number} k */
> function choose(xs,k) {
>   if (!Number.isSafeInteger(k)||k<0) throw new RangeError()
>   /** @type {string[][]} */ const out=[]
>   /** @type {string[]} */ const path=[]
>   function visit(start=0) {
>     if (path.length===k) {out.push(path.slice());return}
>     const need=k-path.length
>     for (let i=start;i<=xs.length-need;i++) {
>       path.push(xs[i]); visit(i+1); path.pop()
>     }
>   }
>   visit()
>   return out
> }
> assert.deepEqual(choose(["a","b","c"],2),[["a","b"],["a","c"],["b","c"]])
> assert.deepEqual(choose([],0),[[]])
> ```

### What can break #level/senior

**When is pruning correct?** A branch may be removed only when no completion can satisfy the contract. Fewer remaining positions than needed is a sufficient proof.[^lab]

**Can repeated values yield duplicate results?** Positions are distinct here. To produce unique value groups, sort and skip equal sibling choices at the same depth while allowing duplicates deeper down.[^lab]

### Try it before reading the answer

Replace path.slice() with path.

> [!example]- One way to check your solution
> Every output aliases the same array. After backtracking each one appears empty. Check identity as well as contents.

> [!ai] Verified on 2026-12-15
> The new runnable example passed on Node 26.15.0 with strict JavaScript checking in TypeScript 7.0.2. Browser support comes from documentation.

## Check yourself

> [!question]- Why pop a candidate when backtracking over shortlists?
> The next sibling branch must start with exactly the parent’s prefix. A matching pop restores that invariant.

> [!question]- When is pruning correct?
> A branch may be removed only when no completion can satisfy the contract. Fewer remaining positions than needed is a sufficient proof.

## Related

[[_JavaScript|JavaScript]] · [[JavaScript Dependency Ordering and Cycles]]

[^lab]: [[src 2026-12-15 javascript language and runtimes]] · [[src 2026-12-15 javascript algorithms]] — Algorithms · MIT 6.006 lecture 15 and [[Programming Fundamentals Recursion and Dynamic Programming]]. The job-feed constraints and exercises are teaching examples.

> [!lesson-nav] JavaScript · 43 of 62
> [[JavaScript Dependency Ordering and Cycles|← Previous]] · [[_JavaScript|Topic map]] · [[JavaScript Dynamic Programming and Edit Distance|Next → Dynamic Programming and Edit Distance]]
