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
uses: ["[[JavaScript Stable Merge Sort]]", "[[JavaScript Designing Testable Modules]]"]
levels: [junior, mid, senior]
aliases: []
tags: [javascript, enriched, scenario]
---

# JavaScript Scenario - Unstable Ranked Pages

> [!abstract] Your task
> Two equally scored jobs switch pages whenever the backend changes their input order.

## Clarify the contract

Do we need a fixed order across different inputs? Yes, for distinct stable ids at a fixed dataset revision.

Try it in `src/ranking.mjs` before opening the solution. Run `node src/ranking.mjs`. Write a failing assertion first.

## Options #level/mid

Stable sort preserves whichever tie order arrived. A deterministic secondary key makes the order independent of arrival.[^1]

## Build and test #level/senior

Compare descending finite scores then ascending id. Exercise reversed arrival and verify that neither original array is sorted in place.[^1]

> [!example]- Compare your implementation
> ```js
> import assert from "node:assert/strict"
> const jobs=[{id:"z",s:5},{id:"a",s:5},{id:"b",s:9}]
> function order(rows=jobs) {
>   return rows.toSorted((a,b)=>b.s-a.s||(a.id<b.id?-1:a.id>b.id?1:0))
>     .map(x=>x.id)
> }
> assert.deepEqual(order(),["b","a","z"])
> assert.deepEqual(order(),order(jobs.toReversed()))
> assert.equal(jobs[0].id,"z")
> ```

## Code review

A comparator returning only true or false never expresses both directions. Sorting pages independently cannot produce a global top k.

## Say it in 30 seconds

Yes, for distinct stable ids at a fixed dataset revision. Compare descending finite scores then ascending id. Exercise reversed arrival and verify that neither original array is sorted in place.

## Check yourself

> [!question]- What belongs in a cursor for this ranking?
> Include the score and id under the same ordering and filtering rules. If rows can change mid-read, define snapshot or refresh semantics.

> [!question]- Which assumption would change your design?
> Stable sort preserves whichever tie order arrived. A deterministic secondary key makes the order independent of arrival.

> [!ai] Verified on 2026-12-15
> The new runnable example passed on Node 26.15.0 with strict JavaScript checking in TypeScript 7.0.2. Browser support comes from documentation.

## Related

[[JavaScript Stable Merge Sort]] · [[JavaScript Designing Testable Modules]] · [[_JavaScript|JavaScript]]

[^1]: [[JavaScript Stable Merge Sort]] and [[JavaScript Designing Testable Modules]] for the underlying behavior. [[src 2026-12-15 javascript language and runtimes]] · [[src 2026-12-15 javascript algorithms]] · [[src 2026-12-15 javascript libraries]].

> [!lesson-nav] JavaScript · 57 of 62
> [[JavaScript Scenario - Cache Eviction Under Load|← Previous]] · [[_JavaScript|Topic map]] · [[JavaScript Scenario - Prerequisite Cycle Report|Next → Scenario - Prerequisite Cycle Report]]
