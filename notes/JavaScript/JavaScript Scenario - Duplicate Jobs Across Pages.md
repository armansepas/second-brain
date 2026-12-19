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
uses: ["[[JavaScript Collections and Immutability]]", "[[JavaScript Designing Testable Modules]]"]
levels: [junior, mid, senior]
aliases: []
tags: [javascript, enriched, scenario]
---

# JavaScript Scenario - Duplicate Jobs Across Pages

> [!abstract] Your task
> Two pages contain j1. Page two changes the title and the user expects the first position to stay fixed.

## Clarify the contract

Is arrival order authoritative? Here revision wins and equal revisions keep the first copy.

Try it in `src/duplicates.mjs` before opening the solution. Run `node src/duplicates.mjs`. Write a failing assertion first.

## Options #level/mid

A Set of objects compares references. A Map keyed by id gives explicit conflict resolution. For a global ranking, sort the survivors after reconciliation.[^1]

## Build and test #level/senior

Keep the highest revision per id. Overwriting an existing Map entry preserves its position. Test a stale row arriving last.[^1]

> [!example]- Compare your implementation
> ```js
> import assert from "node:assert/strict"
> const rows=[{id:"a",v:1},{id:"b",v:1},{id:"a",v:3},{id:"a",v:2}]
> const index=new Map()
> for (const x of rows) {
>   const prev=index.get(x.id)
>   if (!prev || x.v>prev.v) index.set(x.id,x)
> }
> assert.deepEqual([...index.values()].map(x=>x.v),[3,1])
> ```

## Code review

Last arrival wins only when transport order matches business order. An old response can overwrite a correction.

## Say it in 30 seconds

Here revision wins and equal revisions keep the first copy. Keep the highest revision per id. Overwriting an existing Map entry preserves its position. Test a stale row arriving last.

## Check yourself

> [!question]- What must be decided when equal revisions disagree?
> Define an explicit tie rule or surface inconsistent data. Relying on network timing makes replay nondeterministic.

> [!question]- Which assumption would change your design?
> A Set of objects compares references. A Map keyed by id gives explicit conflict resolution. For a global ranking, sort the survivors after reconciliation.

> [!ai] Verified on 2026-12-15
> The new runnable example passed on Node 26.15.0 with strict JavaScript checking in TypeScript 7.0.2. Browser support comes from documentation.

## Related

[[JavaScript Collections and Immutability]] · [[JavaScript Designing Testable Modules]] · [[_JavaScript|JavaScript]]

[^1]: [[JavaScript Collections and Immutability]] and [[JavaScript Designing Testable Modules]] for the underlying behavior. [[src 2026-12-15 javascript language and runtimes]] · [[src 2026-12-15 javascript algorithms]] · [[src 2026-12-15 javascript libraries]].

> [!lesson-nav] JavaScript · 54 of 62
> [[JavaScript Scenario - Importing Sparse Salaries|← Previous]] · [[_JavaScript|Topic map]] · [[JavaScript Scenario - A Failing Company Batch|Next → Scenario - A Failing Company Batch]]
