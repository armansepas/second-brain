---
type: concept
status: draft
sources: ["[[src 2026-12-15 javascript language and runtimes]]"]
created: 2026-12-15
updated: 2026-12-15
verified:
review_after: 2027-01-15
generated_by: "gpt-6.3-astra · medium · Codex (T3 Code)"
levels: [junior, mid, senior]
aliases: []
tags: [javascript, enriched, concept]
---

# JavaScript What Is New

> [!abstract] Job feed
> December 15, 2026 · Check this page when a code review introduces an unfamiliar API. The job feed targets browsers and Node 26.15.0.

## What changed for Fetch?

The browser Fetch API predates ES2026. Node initially added it in 16.15 and 17.5, removed the flag in 18 and marked it stable in 21. The useful upgrade for a search box is combining a caller’s cancellation signal with a deadline.[^lab]

1. Start with [[Web Platform Fetch API]] to build a GET and JSON POST.
2. Run [[JavaScript Fetch and Cancellation]] and deliberately consume a body twice.
3. Reproduce [[JavaScript Scenario - Stale Search Results]] and explain why cancellation alone cannot protect the UI.

## Design and behavior

**Does the year identify browser support?** An edition tells you which features are standardized together. The engines that execute the application decide availability.

**Language timeline.** ES2023 added copying array methods. ES2024 added grouping and Promise.withResolvers. ES2025 added Set operations, iterator helpers, Promise.try and RegExp.escape. ES2026 includes Map insertion helpers, Iterator.concat, Array.fromAsync, JSON source access, Uint8Array base64 and hex conversions, and Math.sumPrecise.

**Since the November notes.** TC39 now lists Import Text as finished. Temporal, explicit resource management and joint iteration are also on the finished list. Check actual support before adopting any of them.

**Host updates.** Node 26.15.0 shipped December 9 as a security release. Fetch is an established host API. Learn the newer cancellation patterns in [[JavaScript Fetch and Cancellation]] and the HTTP rules in [[Web Platform Fetch API]].

| Capability | Chrome | Firefox | Safari | Node |
|---|---|---|---|---|
| fetch without flag | 42 | 39 | 10.1 | 18 |
| RegExp.escape | 136 | 134 | 18.2 | 24 |
| Map.getOrInsert | 145 | 144 | 26.2 | 26 |
| Iterator.concat | 146 | 147 | 26.4 | 26 |
| Temporal | 144 | 139 | 27.3 | 26 |
| Math.sumPrecise | 147 | 137 | 26.2 | absent in 26.15.0 |

**Next review.** Compare [finished proposals](https://github.com/tc39/proposals/blob/main/finished-proposals.md), [Node changes](https://github.com/nodejs/node/blob/main/doc/changelogs/CHANGELOG_V26.md) and the MDN compatibility table for the method. Record the date, exact target, previous status and a passing example.[^lab]

### Why check the Node patch version too? #level/mid

Release notes can change the deployment decision independently of syntax support. Record the exact runtime used in CI.[^lab]

```mermaid
flowchart LR
  A["Feature"] --> B["Runtime probe"] --> C["Ship decision"]
```
*Feature → Runtime probe → Ship decision in the example below.*[^lab]

Use `src/updates.mjs` for this isolated job-feed exercise. Run `node src/updates.mjs`.

```js
import assert from "node:assert/strict"
const groups = new Map()
groups.getOrInsertComputed("js",()=>new Set()).add("j1")
assert.equal(groups.get("js").size,1)
const iter = /** @type {typeof Iterator & {concat:(...xs:number[][])=>IteratorObject<number>}} */ (Iterator)
assert.deepEqual(iter.concat([1],[2]).toArray(),[1,2])
assert.equal(Uint8Array.fromHex("ff").toBase64(),"/w==")
assert.equal(typeof Reflect.get(Math,"sumPrecise"),"undefined") // Node 26.15
```

### What can break #level/senior

**Why can an ES2026 feature fail in a newer runtime?** Implementations ship features on separate schedules. Math.sumPrecise is absent in the tested Node build even though other ES2026 features work.[^lab]

**Can you substitute reduce for precise summation?** Ordinary left-to-right addition can lose low-order values through rounding. A fallback needs a numerical accuracy contract and cancellation tests such as a large positive value, one, then its negative.[^lab]

### Try it before reading the answer

Which rows block a deployment supporting Safari 26.2?

> [!example]- One way to check your solution
> The minimum for Iterator.concat is 26.4 and for Temporal is 27.3. Choose a tested fallback or change the minimum.

> [!ai] Verified on 2026-12-15
> The new runnable example passed on Node 26.15.0 with strict JavaScript checking in TypeScript 7.0.2. Browser support comes from documentation.

## Check yourself

> [!question]- Does the year identify browser support?
> An edition tells you which features are standardized together. The engines that execute the application decide availability.

> [!question]- Why can an ES2026 feature fail in a newer runtime?
> Implementations ship features on separate schedules. Math.sumPrecise is absent in the tested Node build even though other ES2026 features work.

## Related

[[_JavaScript|JavaScript]] · [[JavaScript Temporal]]

[^lab]: [[src 2026-12-15 javascript language and runtimes]] — ECMA-262 introduction, TC39 finished list and MDN BCD 8.1.13. The job-feed constraints and exercises are teaching examples.

> [!lesson-nav] JavaScript · 13 of 62
> [[JavaScript Temporal|← Previous]] · [[_JavaScript|Topic map]] · [[JavaScript Operators and Destructuring|Next → Operators and Destructuring]]
