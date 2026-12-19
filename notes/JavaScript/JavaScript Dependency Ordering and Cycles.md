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

# JavaScript Dependency Ordering and Cycles

> [!abstract] Job feed
> A feed must load companies and tags before ranking. A cyclic dependency should fail visibly instead of recursing forever.

## Design and behavior

**What is a topological order?** It is a linear arrangement satisfying all prerequisite constraints. Several orders may be valid.

Store edges from each task to its prerequisites. Unseen, active and done are the three DFS states. Reaching an active node closes a directed cycle on the current path. A done node is safe to reuse.

**Proof.** A node is appended only after every prerequisite has finished, so each required ordering holds. Every finite acyclic graph terminates because each unseen node is entered once. O(V+E) expected work and O(V) metadata plus at most V stack frames. A missing key here represents a leaf.[^lab]

### Why distinguish active from done? #level/mid

A return to the current path proves a cycle. Reusing a completed dependency is normal in a directed acyclic graph.[^lab]

```mermaid
flowchart LR
  A["Dependencies"] --> B["DFS finish order"] --> C["Build plan"]
```
*Dependencies → DFS finish order → Build plan in the example below.*[^lab]

Use `src/dag.mjs` for this isolated job-feed exercise. Run `node src/dag.mjs`.

> [!example]- Full implementation and assertions
> ```js
> import assert from "node:assert/strict"
> /** @param {Map<string,string[]>} deps */
> function order(deps) {
>   const active=new Set(),done=new Set()
>   /** @type {string[]} */ const out=[]
>   function visit(u="") {
>     if (active.has(u)) throw new Error("cycle at "+u)
>     if (done.has(u)) return
>     active.add(u)
>     for (const v of deps.get(u)??[]) visit(v)
>     active.delete(u); done.add(u); out.push(u)
>   }
>   for (const u of deps.keys()) visit(u)
>   return out
> }
> assert.deepEqual(order(new Map([["rank",["tags","companies"]]])),["tags","companies","rank"])
> assert.throws(()=>order(new Map([["a",["a"]]])),/cycle/)
> ```

### What can break #level/senior

**When must you reverse DFS finish order to schedule prerequisites?** This representation points toward prerequisites. With edges from prerequisite to consumer, reverse DFS finish order instead.[^lab]

**How do you handle an extremely deep chain?** Use explicit enter and exit stack records or process zero-indegree vertices with a queue. A recursive implementation can overflow even on an acyclic graph.[^lab]

### Try it before reading the answer

Make two tasks depend on tags. Does that form a cycle?

> [!example]- One way to check your solution
> No. The second visit finds a done node. Test that tags appears once and before both consumers.

> [!ai] Verified on 2026-12-15
> The new runnable example passed on Node 26.15.0 with strict JavaScript checking in TypeScript 7.0.2. Browser support comes from documentation.

## Check yourself

> [!question]- What is a topological order?
> It is a linear arrangement satisfying all prerequisite constraints. Several orders may be valid.

> [!question]- When must you reverse DFS finish order to schedule prerequisites?
> This representation points toward prerequisites. With edges from prerequisite to consumer, reverse DFS finish order instead.

## Related

[[_JavaScript|JavaScript]] · [[JavaScript Graph Traversal and Shortest Paths]]

[^lab]: [[src 2026-12-15 javascript language and runtimes]] · [[src 2026-12-15 javascript algorithms]] — Algorithms · MIT 6.006 lecture 10 and [[Programming Fundamentals Graphs, BFS and DFS]]. The job-feed constraints and exercises are teaching examples.

> [!lesson-nav] JavaScript · 42 of 62
> [[JavaScript Graph Traversal and Shortest Paths|← Previous]] · [[_JavaScript|Topic map]] · [[JavaScript Backtracking and Subsets|Next → Backtracking and Subsets]]
