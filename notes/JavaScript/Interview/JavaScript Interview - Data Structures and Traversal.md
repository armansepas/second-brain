---
type: interview
status: draft
sources: ["[[src 2026-12-15 javascript language and runtimes]]", "[[src 2026-12-15 javascript algorithms]]", "[[src 2026-12-15 javascript libraries]]"]
created: 2026-12-15
updated: 2026-12-15
verified:
review_after: 2027-06-15
generated_by: "gpt-6.3-astra · medium · Codex (T3 Code)"
topics: ["[[JavaScript Linked Lists Stacks and Queues]]", "[[JavaScript Search Trees and Tries]]", "[[JavaScript Graph Traversal and Shortest Paths]]"]
levels: [junior, mid, senior]
aliases: []
tags: [javascript, enriched, interview]
---

# JavaScript Interview - Data Structures and Traversal

> [!abstract] Practice aloud
> Give a direct answer, explain the behavior and offer one test that would expose a mistake. Open the answer only after committing to a prediction.

> [!ai] Verified on 2026-12-15
> The linked lesson exercises ran on Node 26.15.0 and passed strict JavaScript checks with TypeScript 7.0.2. Browser compatibility is documented separately in [[JavaScript What Is New]].

## Easy

### Q1 · easy · What order does a queue guarantee?

> [!success]- Answer
> First in, first out. A stack is last in, first out and is useful for nested work or undo.
>
> **Learn it** · [[JavaScript Linked Lists Stacks and Queues#Design and behavior]]

### Q2 · easy · What does a trie edge represent?

> [!success]- Answer
> Each edge consumes the next symbol of a key. All descendants share the path prefix.
>
> **Learn it** · [[JavaScript Search Trees and Tries#Design and behavior]]

### Q3 · easy · How can BFS return a path without copying paths into every queue entry?

> [!success]- Answer
> One predecessor per discovered vertex lets you reconstruct a path backward without copying entire paths into the queue.
>
> **Learn it** · [[JavaScript Graph Traversal and Shortest Paths#Design and behavior]]

## Medium

### Q4 · medium · Why keep a tail pointer? #level/mid

> [!success]- Answer
> Appending at the tail without a pointer requires walking the list. A tail makes linking a new end constant work.
>
> **Learn it** · [[JavaScript Linked Lists Stacks and Queues#Why keep a tail pointer?]]

### Q5 · medium · Why can an ordinary search tree take linear time? #level/mid

> [!success]- Answer
> Sorted inserts into an unbalanced tree can create a single chain. Search time depends on height.
>
> **Learn it** · [[JavaScript Search Trees and Tries#Why can an ordinary search tree take linear time?]]

### Q6 · medium · When should a node be marked seen? #level/mid

> [!success]- Answer
> Mark on enqueue. Otherwise different parents may schedule the same vertex before its first removal.
>
> **Learn it** · [[JavaScript Graph Traversal and Shortest Paths#When should a node be marked seen?]]

## Hard

### Q7 · hard · Why test a linked queue by draining it and then refilling it? #level/senior

> [!success]- Answer
> A stale tail after removing the last node can attach new values to a disconnected chain. Verify both empty state and the next insertion.
>
> **Learn it** · [[JavaScript Linked Lists Stacks and Queues#What can break]]

### Q8 · hard · Does finding the prefix finish autocomplete? #level/senior

> [!success]- Answer
> The matching subtree can contain the entire dictionary. Limit traversal or cache ranked suggestions for frequently used prefixes.
>
> **Learn it** · [[JavaScript Search Trees and Tries#What can break]]

### Q9 · hard · Does depth-first search find a shortest path? #level/senior

> [!success]- Answer
> DFS can follow a long branch before seeing a direct edge. BFS layers guarantee the fewest edges in the equal-cost case.
>
> **Learn it** · [[JavaScript Graph Traversal and Shortest Paths#What can break]]

## Expert

### Q10 · expert · Would an array with a head cursor be better? #level/senior

> [!success]- Answer
> It offers simple indexed reads and fewer nodes. Clear consumed references and compact periodically to avoid retaining processed jobs. Measure before choosing.
>
> **Learn it** · [[JavaScript Linked Lists Stacks and Queues#What can break]]

### Q11 · expert · Why avoid recursive trie autocomplete that spreads child results into an array? #level/senior

> [!success]- Answer
> Recursive traversal consumes stack depth, copies intermediate arrays and spreads children into function arguments. Stream results with an explicit stack and stop at the display limit.
>
> **Learn it** · [[JavaScript Search Trees and Tries#What can break]]

### Q12 · expert · What if two shortest paths exist? #level/senior

> [!success]- Answer
> First discovery chooses one based on adjacency order. For all shortest paths retain equal-distance predecessors and account for potentially large output.
>
> **Learn it** · [[JavaScript Graph Traversal and Shortest Paths#What can break]]

## Related

[[JavaScript Linked Lists Stacks and Queues]] · [[JavaScript Search Trees and Tries]] · [[JavaScript Graph Traversal and Shortest Paths]] · [[_JavaScript Interview|Interview bank]]

> [!lesson-nav] JavaScript Interview · 16 of 17
> [[JavaScript Interview - Ordering and Selection|← Previous]] · [[_JavaScript Interview|Interview map]] · [[JavaScript Interview - Recursive Algorithms|Next → Recursive Algorithms]]
