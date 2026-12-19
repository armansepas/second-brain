---
type: interview
status: draft
sources: ["[[src 2026-12-15 javascript language and runtimes]]", "[[src 2026-12-15 javascript algorithms]]", "[[src 2026-12-15 javascript libraries]]"]
created: 2026-12-15
updated: 2026-12-15
verified:
review_after: 2027-06-15
generated_by: "gpt-6.3-astra · medium · Codex (T3 Code)"
topics: ["[[JavaScript Dependency Ordering and Cycles]]", "[[JavaScript Backtracking and Subsets]]", "[[JavaScript Dynamic Programming and Edit Distance]]"]
levels: [junior, mid, senior]
aliases: []
tags: [javascript, enriched, interview]
---

# JavaScript Interview - Recursive Algorithms

> [!abstract] Practice aloud
> Give a direct answer, explain the behavior and offer one test that would expose a mistake. Open the answer only after committing to a prediction.

> [!ai] Verified on 2026-12-15
> The linked lesson exercises ran on Node 26.15.0 and passed strict JavaScript checks with TypeScript 7.0.2. Browser compatibility is documented separately in [[JavaScript What Is New]].

## Easy

### Q1 · easy · What is a topological order?

> [!success]- Answer
> It is a linear arrangement satisfying all prerequisite constraints. Several orders may be valid.
>
> **Learn it** · [[JavaScript Dependency Ordering and Cycles#Design and behavior]]

### Q2 · easy · Why pop a candidate when backtracking over shortlists?

> [!success]- Answer
> The next sibling branch must start with exactly the parent’s prefix. A matching pop restores that invariant.
>
> **Learn it** · [[JavaScript Backtracking and Subsets#Design and behavior]]

### Q3 · easy · What makes edit distance a dynamic programming problem?

> [!success]- Answer
> Different edit sequences revisit the same prefix pair. Save each subproblem result and combine smaller optimal solutions.
>
> **Learn it** · [[JavaScript Dynamic Programming and Edit Distance#Design and behavior]]

## Medium

### Q4 · medium · Why distinguish active from done? #level/mid

> [!success]- Answer
> A return to the current path proves a cycle. Reusing a completed dependency is normal in a directed acyclic graph.
>
> **Learn it** · [[JavaScript Dependency Ordering and Cycles#Why distinguish active from done?]]

### Q5 · medium · Why recurse from i plus one when enumerating combinations? #level/mid

> [!success]- Answer
> Later positions prevent both reusing the current item and generating the same positions in another order.
>
> **Learn it** · [[JavaScript Backtracking and Subsets#Why recurse from i plus one when enumerating combinations?]]

### Q6 · medium · How does memoization differ from tabulation? #level/mid

> [!success]- Answer
> Memoization caches recursive calls on demand. Tabulation explicitly fills states in dependency order and avoids recursive stack growth.
>
> **Learn it** · [[JavaScript Dynamic Programming and Edit Distance#How does memoization differ from tabulation?]]

## Hard

### Q7 · hard · When must you reverse DFS finish order to schedule prerequisites? #level/senior

> [!success]- Answer
> This representation points toward prerequisites. With edges from prerequisite to consumer, reverse DFS finish order instead.
>
> **Learn it** · [[JavaScript Dependency Ordering and Cycles#What can break]]

### Q8 · hard · When is pruning correct? #level/senior

> [!success]- Answer
> A branch may be removed only when no completion can satisfy the contract. Fewer remaining positions than needed is a sufficient proof.
>
> **Learn it** · [[JavaScript Backtracking and Subsets#What can break]]

### Q9 · hard · What information do rolling rows discard? #level/senior

> [!success]- Answer
> Two rows suffice for the final cost. Recovering a particular edit script requires saved decisions, a larger table or recomputation.
>
> **Learn it** · [[JavaScript Dynamic Programming and Edit Distance#What can break]]

## Expert

### Q10 · expert · How do you handle an extremely deep chain? #level/senior

> [!success]- Answer
> Use explicit enter and exit stack records or process zero-indegree vertices with a queue. A recursive implementation can overflow even on an acyclic graph.
>
> **Learn it** · [[JavaScript Dependency Ordering and Cycles#What can break]]

### Q11 · expert · Can repeated values yield duplicate results? #level/senior

> [!success]- Answer
> Positions are distinct here. To produce unique value groups, sort and skip equal sibling choices at the same depth while allowing duplicates deeper down.
>
> **Learn it** · [[JavaScript Backtracking and Subsets#What can break]]

### Q12 · expert · Why might an emoji replacement cost more than one? #level/senior

> [!success]- Answer
> This implementation operates on code points. A user-visible grapheme may span several points. Segment and normalize according to the search contract first.
>
> **Learn it** · [[JavaScript Dynamic Programming and Edit Distance#What can break]]

## Related

[[JavaScript Dependency Ordering and Cycles]] · [[JavaScript Backtracking and Subsets]] · [[JavaScript Dynamic Programming and Edit Distance]] · [[_JavaScript Interview|Interview bank]]

> [!lesson-nav] JavaScript Interview · 17 of 17
> [[JavaScript Interview - Data Structures and Traversal|← Previous]] · [[_JavaScript Interview|Interview map]] · [[_TypeScript|Next → TypeScript]]
