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

# JavaScript Graph Traversal and Shortest Paths

> [!abstract] Job feed
> Find the fewest prerequisite hops between two skills. Edges represent directed transitions with equal cost.

## Design and behavior

**How can BFS return a path without copying paths into every queue entry?** One predecessor per discovered vertex lets you reconstruct a path backward without copying entire paths into the queue.

Enqueue the start, then process its outgoing neighbors. Record each predecessor at discovery time. The queue contains vertices in nondecreasing distance because all neighbors of a distance-d vertex enter at d+1 behind the existing frontier.

**Proof.** If a shorter path to a newly discovered vertex existed, its predecessor would have been processed earlier. That contradicts first discovery. Marking on enqueue limits each vertex to one queue entry. Scan each reachable edge once. O(V+E) expected work for adjacency lists, O(V) auxiliary storage.[^lab]

### When should a node be marked seen? #level/mid

Mark on enqueue. Otherwise different parents may schedule the same vertex before its first removal.[^lab]

```mermaid
flowchart LR
  A["Start skill"] --> B["FIFO frontier"] --> C["Shortest path"]
```
*Start skill → FIFO frontier → Shortest path in the example below.*[^lab]

Use `src/bfs.mjs` for this isolated job-feed exercise. Run `node src/bfs.mjs`.

> [!example]- Full implementation and assertions
> ```js
> import assert from "node:assert/strict"
> /** @param {Map<string,string[]>} g @param {string} start @param {string} goal */
> function path(g,start,goal) {
>   const q=[start]
>   /** @type {Map<string,string|null>} */ const prev=new Map([[start,null]])
>   for (let i=0;i<q.length;i++) {
>     const u=q[i]
>     if (u===goal) break
>     for (const v of g.get(u)??[]) {
>       if (prev.has(v)) continue
>       prev.set(v,u); q.push(v)
>     }
>   }
>   if (!prev.has(goal)) return null
>   const out=[]
>   /** @type {string|null|undefined} */ let cur=goal
>   while (cur!=null) { out.push(cur); cur=prev.get(cur) }
>   return out.reverse()
> }
> const g=new Map([["js",["node","web"]],["node",["js","api"]]])
> assert.deepEqual(path(g,"js","api"),["js","node","api"])
> assert.equal(path(g,"api","js"),null)
> ```

### What can break #level/senior

**Does depth-first search find a shortest path?** DFS can follow a long branch before seeing a direct edge. BFS layers guarantee the fewest edges in the equal-cost case.[^lab]

**What if two shortest paths exist?** First discovery chooses one based on adjacency order. For all shortest paths retain equal-distance predecessors and account for potentially large output.[^lab]

### Try it before reading the answer

Add a direct edge from js to api with cost 9 and two edges costing 1 each.

> [!example]- One way to check your solution
> BFS chooses one hop costing 9. The cheaper two-hop route costs 2. Switch to a weighted shortest-path algorithm for that objective.

> [!ai] Verified on 2026-12-15
> The new runnable example passed on Node 26.15.0 with strict JavaScript checking in TypeScript 7.0.2. Browser support comes from documentation.

## Check yourself

> [!question]- How can BFS return a path without copying paths into every queue entry?
> One predecessor per discovered vertex lets you reconstruct a path backward without copying entire paths into the queue.

> [!question]- Does depth-first search find a shortest path?
> DFS can follow a long branch before seeing a direct edge. BFS layers guarantee the fewest edges in the equal-cost case.

## Related

[[_JavaScript|JavaScript]] · [[JavaScript Search Trees and Tries]]

[^lab]: [[src 2026-12-15 javascript language and runtimes]] · [[src 2026-12-15 javascript algorithms]] — Algorithms · MIT 6.006 lecture 9 and [[Programming Fundamentals Graphs, BFS and DFS]]. The job-feed constraints and exercises are teaching examples.

> [!lesson-nav] JavaScript · 41 of 62
> [[JavaScript Search Trees and Tries|← Previous]] · [[_JavaScript|Topic map]] · [[JavaScript Dependency Ordering and Cycles|Next → Dependency Ordering and Cycles]]
