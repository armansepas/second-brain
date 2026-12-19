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
uses: ["[[JavaScript Function Composition and Memoization]]", "[[JavaScript Collections and Immutability]]"]
levels: [junior, mid, senior]
aliases: []
tags: [javascript, enriched, scenario]
---

# JavaScript Scenario - Cache Eviction Under Load

> [!abstract] Your task
> A query cache with a capacity of two must retain the two most recently used searches.

## Clarify the contract

Do reads count as use? Yes. A hit refreshes recency even if the cached value is zero.

Try it in `src/evict.mjs` before opening the solution. Run `node src/evict.mjs`. Write a failing assertion first.

## Options #level/mid

A plain Map records insertion order. For a small LRU cache refresh with delete and set. A linked list plus an index offers explicit control at greater implementation cost.[^1]

## Build and test #level/senior

Every hit moves to the end. On insertion beyond capacity evict the first key. Demonstrate a hit changing the victim.[^1]

> [!example]- Compare your implementation
> ```js
> import assert from "node:assert/strict"
> const cache=new Map()
> function remember(key="",value=0) {
>   cache.delete(key); cache.set(key,value)
>   if (cache.size>2) cache.delete(cache.keys().next().value)
> }
> function read(key="") {
>   if (!cache.has(key)) return undefined
>   const value=cache.get(key)
>   remember(key,value); return value
> }
> remember("a",0);remember("b",2)
> assert.equal(read("a"),0)
> remember("c",3)
> assert.deepEqual([...cache.keys()],["a","c"])
> ```

## Code review

Overwriting without deleting keeps the original insertion position. Capacity alone cannot ensure freshness or isolate users.

## Say it in 30 seconds

A hit refreshes recency even if the cached value is zero. Every hit moves to the end. On insertion beyond capacity evict the first key. Demonstrate a hit changing the victim.

## Check yourself

> [!question]- What if the entries vary dramatically in size?
> A count limit bounds keys, not bytes. Track an estimated weight, evict until under budget and define behavior for a single oversized value.

> [!question]- Which assumption would change your design?
> A plain Map records insertion order. For a small LRU cache refresh with delete and set. A linked list plus an index offers explicit control at greater implementation cost.

> [!ai] Verified on 2026-12-15
> The new runnable example passed on Node 26.15.0 with strict JavaScript checking in TypeScript 7.0.2. Browser support comes from documentation.

## Related

[[JavaScript Function Composition and Memoization]] · [[JavaScript Collections and Immutability]] · [[_JavaScript|JavaScript]]

[^1]: [[JavaScript Function Composition and Memoization]] and [[JavaScript Collections and Immutability]] for the underlying behavior. [[src 2026-12-15 javascript language and runtimes]] · [[src 2026-12-15 javascript algorithms]] · [[src 2026-12-15 javascript libraries]].

> [!lesson-nav] JavaScript · 56 of 62
> [[JavaScript Scenario - A Failing Company Batch|← Previous]] · [[_JavaScript|Topic map]] · [[JavaScript Scenario - Unstable Ranked Pages|Next → Scenario - Unstable Ranked Pages]]
