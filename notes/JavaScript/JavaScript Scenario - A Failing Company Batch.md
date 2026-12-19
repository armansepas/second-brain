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
uses: ["[[JavaScript Concurrency and Backpressure]]", "[[JavaScript Promises and Async Await]]"]
levels: [junior, mid, senior]
aliases: []
tags: [javascript, enriched, scenario]
---

# JavaScript Scenario - A Failing Company Batch

> [!abstract] Your task
> One company is unavailable. The page should still show the other companies with their matching jobs.

## Clarify the contract

Can the feed be partially useful? Yes. Keep a failure record in the original position.

Try it in `src/batch.mjs` before opening the solution. Run `node src/batch.mjs`. Write a failing assertion first.

## Options #level/mid

Promise.all is useful for atomic results. allSettled preserves partial outcomes. Neither limits starts, so add a worker limit for large feeds.[^1]

## Build and test #level/senior

Use a synthetic rejection to exercise the failure path. Associate each settlement with its input id before filtering.[^1]

> [!example]- Compare your implementation
> ```js
> import assert from "node:assert/strict"
> const ids=["a","b","c"]
> const results=await Promise.allSettled(ids.map(async id=>{
>   if (id==="b") throw new Error("offline")
>   return id.toUpperCase()
> }))
> const rows=results.map((r,i)=>[ids[i],r.status==="fulfilled"?r.value:null])
> assert.deepEqual(rows,[["a","A"],["b",null],["c","C"]])
> ```

## Code review

Filtering successes before pairing them with ids shifts every later record. A successful logo can appear on the wrong company.

## Say it in 30 seconds

Keep a failure record in the original position. Use a synthetic rejection to exercise the failure path. Associate each settlement with its input id before filtering.

## Check yourself

> [!question]- How would you retry only the missing companies?
> Keep rejected positions paired with their ids. Classify retryable failures, run only those ids within the shared limit and merge by id.

> [!question]- Which assumption would change your design?
> Promise.all is useful for atomic results. allSettled preserves partial outcomes. Neither limits starts, so add a worker limit for large feeds.

> [!ai] Verified on 2026-12-15
> The new runnable example passed on Node 26.15.0 with strict JavaScript checking in TypeScript 7.0.2. Browser support comes from documentation.

## Related

[[JavaScript Concurrency and Backpressure]] · [[JavaScript Promises and Async Await]] · [[_JavaScript|JavaScript]]

[^1]: [[JavaScript Concurrency and Backpressure]] and [[JavaScript Promises and Async Await]] for the underlying behavior. [[src 2026-12-15 javascript language and runtimes]] · [[src 2026-12-15 javascript algorithms]] · [[src 2026-12-15 javascript libraries]].

> [!lesson-nav] JavaScript · 55 of 62
> [[JavaScript Scenario - Duplicate Jobs Across Pages|← Previous]] · [[_JavaScript|Topic map]] · [[JavaScript Scenario - Cache Eviction Under Load|Next → Scenario - Cache Eviction Under Load]]
