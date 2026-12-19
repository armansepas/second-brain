---
type: scenario
status: draft
sources: ["[[src 2026-12-15 javascript language and runtimes]]", "[[src 2026-12-15 javascript algorithms]]", "[[src 2026-12-15 javascript libraries]]"]
created: 2026-12-15
updated: 2026-12-15
verified:
review_after: 2027-06-15
generated_by: "gpt-6.3-astra · medium · Codex (T3 Code)"
level: senior
uses: ["[[JavaScript Dependency Ordering and Cycles]]", "[[JavaScript Graph Traversal and Shortest Paths]]"]
levels: [junior, mid, senior]
aliases: []
tags: [javascript, enriched, scenario]
---

# JavaScript Scenario - Prerequisite Cycle Report

> [!abstract] Your task
> A training plan contains a cycle. The editor needs the cycle itself so someone can fix the data.

## Clarify the contract

Return one witness or all cycles? One closed path is enough. A shared prerequisite alone is valid.

Try it in `src/cycle.mjs` before opening the solution. Run `node src/cycle.mjs`. Write a failing assertion first.

## Options #level/mid

A boolean visited flag loses the current path. Track active positions to recover the exact cycle. A completed set avoids traversing valid shared subgraphs repeatedly.[^1]

## Build and test #level/senior

Record each entry position before descent. A back edge slices out the cycle. Remove active entries on normal return.[^1]

> [!example]- Compare your implementation
> ```js
> import assert from "node:assert/strict"
> const edges=new Map([["feed",["a"]],["a",["b"]],["b",["a"]]])
> const active=new Map(),done=new Set()
> /** @type {string[]} */ const route=[]
> /** @returns {string[]|null} */
> function find(u="") {
>   if (active.has(u)) return [...route.slice(active.get(u)),u]
>   if (done.has(u)) return null
>   active.set(u,route.length);route.push(u)
>   for (const v of edges.get(u)??[]) {
>     const hit=find(v)
>     if (hit) return hit // exit the entire single-use search
>   }
>   route.pop();active.delete(u);done.add(u)
>   return null
> }
> assert.deepEqual(find("feed"),["a","b","a"])
> ```

## Code review

Keeping this single-use traversal state between requests would retain the abandoned active path. Allocate it inside a fresh search owner.

## Say it in 30 seconds

One closed path is enough. A shared prerequisite alone is valid. Record each entry position before descent. A back edge slices out the cycle. Remove active entries on normal return.

## Check yourself

> [!question]- How do you report a cycle disconnected from the feed root?
> Start DFS from every unfinished vertex and share the completed set within that scan. Stop at the first witness if the contract asks for one.

> [!question]- Which assumption would change your design?
> A boolean visited flag loses the current path. Track active positions to recover the exact cycle. A completed set avoids traversing valid shared subgraphs repeatedly.

> [!ai] Verified on 2026-12-15
> The new runnable example passed on Node 26.15.0 with strict JavaScript checking in TypeScript 7.0.2. Browser support comes from documentation.

## Related

[[JavaScript Dependency Ordering and Cycles]] · [[JavaScript Graph Traversal and Shortest Paths]] · [[_JavaScript|JavaScript]]

[^1]: [[JavaScript Dependency Ordering and Cycles]] and [[JavaScript Graph Traversal and Shortest Paths]] for the underlying behavior. [[src 2026-12-15 javascript language and runtimes]] · [[src 2026-12-15 javascript algorithms]] · [[src 2026-12-15 javascript libraries]].

> [!lesson-nav] JavaScript · 58 of 62
> [[JavaScript Scenario - Unstable Ranked Pages|← Previous]] · [[_JavaScript|Topic map]] · [[JavaScript Scenario - Unicode Search Highlights|Next → Scenario - Unicode Search Highlights]]
