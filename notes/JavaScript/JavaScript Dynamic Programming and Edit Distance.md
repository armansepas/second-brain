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

# JavaScript Dynamic Programming and Edit Distance

> [!abstract] Job feed
> A misspelled search should still find a nearby title. Compute the fewest single-symbol insertions, deletions and substitutions.

## Design and behavior

**What makes edit distance a dynamic programming problem?** Different edit sequences revisit the same prefix pair. Save each subproblem result and combine smaller optimal solutions.

Let D(i,j) be the edit cost for the first i and j code points. Empty prefixes cost the length of the other prefix. A last deletion uses D(i−1,j)+1, insertion D(i,j−1)+1 and alignment D(i−1,j−1) plus zero for equality or one for substitution.

**Proof.** Every optimal edit sequence admits a final alignment step of one of those types. Replacing a nonoptimal prefix would improve the total, a contradiction. Taking the minimum over valid last steps therefore gives the optimum. Fill shorter prefixes first. O(mn) time for nonempty lengths and O(n) DP storage plus input arrays.[^lab]

### How does memoization differ from tabulation? #level/mid

Memoization caches recursive calls on demand. Tabulation explicitly fills states in dependency order and avoids recursive stack growth.[^lab]

```mermaid
flowchart LR
  A["Two titles"] --> B["Prefix states"] --> C["Edit count"]
```
*Two titles → Prefix states → Edit count in the example below.*[^lab]

Use `src/edit.mjs` for this isolated job-feed exercise. Run `node src/edit.mjs`.

```js
import assert from "node:assert/strict"
function distance(a="",b="") {
  const xs=[...a],ys=[...b]
  let prev=Array.from({length:ys.length+1},(_,j)=>j)
  for (let i=1;i<=xs.length;i++) {
    const row=[i]
    for (let j=1;j<=ys.length;j++)
      row[j]=Math.min(prev[j]+1,row[j-1]+1,
        prev[j-1]+Number(xs[i-1]!==ys[j-1])) // align last pair
    prev=row
  }
  return prev[ys.length]
}
assert.equal(distance("kitten","sitting"),3)
assert.equal(distance("","js"),2)
assert.equal(distance("ab","ba"),2)
```

### What can break #level/senior

**What information do rolling rows discard?** Two rows suffice for the final cost. Recovering a particular edit script requires saved decisions, a larger table or recomputation.[^lab]

**Why might an emoji replacement cost more than one?** This implementation operates on code points. A user-visible grapheme may span several points. Segment and normalize according to the search contract first.[^lab]

### Try it before reading the answer

Explain why ab to ba costs two.

> [!example]- One way to check your solution
> Adjacent transposition is absent from this operation set. Two substitutions work. A transposition-aware definition needs another transition and proof.

> [!ai] Verified on 2026-12-15
> The new runnable example passed on Node 26.15.0 with strict JavaScript checking in TypeScript 7.0.2. Browser support comes from documentation.

## Check yourself

> [!question]- What makes edit distance a dynamic programming problem?
> Different edit sequences revisit the same prefix pair. Save each subproblem result and combine smaller optimal solutions.

> [!question]- What information do rolling rows discard?
> Two rows suffice for the final cost. Recovering a particular edit script requires saved decisions, a larger table or recomputation.

## Related

[[_JavaScript|JavaScript]] · [[JavaScript Backtracking and Subsets]]

[^lab]: [[src 2026-12-15 javascript language and runtimes]] · [[src 2026-12-15 javascript algorithms]] — Algorithms · MIT 6.006 lecture 16, recitation 16 and [[Programming Fundamentals Recursion and Dynamic Programming]]. The job-feed constraints and exercises are teaching examples.

> [!lesson-nav] JavaScript · 44 of 62
> [[JavaScript Backtracking and Subsets|← Previous]] · [[_JavaScript|Topic map]] · [[JavaScript Greedy Interval Scheduling|Next → Greedy Interval Scheduling]]
