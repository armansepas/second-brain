---
type: concept
status: draft
sources: ["[[src 2026-12-15 javascript language and runtimes]]"]
created: 2026-12-15
updated: 2026-12-15
verified:
review_after: 2027-06-15
generated_by: "gpt-6.3-astra · medium · Codex (T3 Code)"
levels: [junior, mid, senior]
aliases: []
tags: [javascript, enriched, concept]
---

# JavaScript Array Method Selection

> [!abstract] Job feed
> A reviewer sees five passes over the same feed. Decide which result each pass promises before trying to fuse them.

## Design and behavior

**Which method answers whether any job is open?** some stops at the first truthy predicate. Use find to retrieve the actual row.

| Need | Methods and behavior |
|---|---|
| Construct | Array(n) creates holes for one numeric length. Array.of(n) stores n. Array.from consumes iterables or array-like values with optional mapping. Array.fromAsync awaits input. Array.isArray checks across realms. |
| Read | at accepts negative offsets. includes can find NaN. indexOf and lastIndexOf use strict equality and return -1 on failure. Supply fromIndex to restrict where the search starts. |
| Predicate | find and findLast return a value or undefined. findIndex and findLastIndex distinguish missing values by -1. some and every short-circuit. |
| Transform | map preserves occupied positions. filter packs survivors. flat defaults to depth one. flatMap maps then flattens one level. concat combines without mutating. |
| Consume | forEach discards callback results. reduce and reduceRight carry state in opposite directions. keys, values and entries produce iterators. Symbol.iterator defaults to values. |
| Edit ends | push and unshift return length. pop and shift return removed values or undefined. |
| Edit ranges | slice copies a half-open range. splice changes the receiver and returns removed items. toSpliced returns the edited copy. fill repeats one value. copyWithin overwrites from the same array. |
| Reorder | sort and reverse mutate. toSorted and toReversed copy. with(index,value) copies one replacement and rejects out-of-range indices. |
| Display | join chooses a separator. toString normally uses join. toLocaleString formats elements with locale options. |

Predicates usually receive value, index and array. Supply thisArg for ordinary callbacks where supported. An arrow ignores it. Use for-of when control flow needs await or break.[^lab]

### What does every return on an empty array, and why? #level/mid

It returns `true` because no element violates the condition. Require positive length separately when at least one match must exist.[^lab]

```mermaid
flowchart LR
  A["Jobs"] --> B["Choose result shape"] --> C["Visible ids"]
```
*Jobs → Choose result shape → Visible ids in the example below.*[^lab]

Use `src/arrays.mjs` for this isolated job-feed exercise. Run `node src/arrays.mjs`.

```js
import assert from "node:assert/strict"
const jobs = [{id:1,open:false},{id:2,open:true}]
const ids = jobs.flatMap(j=>j.open?[j.id]:[]) // zero or one result
assert.deepEqual(ids,[2])
assert.equal(jobs.findLastIndex(j=>j.open),1)
assert.equal(jobs.at(-1)?.id,2)
assert.equal(jobs.every(j=>j.open),false)
assert.ok([NaN].includes(NaN))
assert.equal([NaN].indexOf(NaN),-1)
```

### What can break #level/senior

**Why does an async filter keep closed jobs?** A promise is truthy. filter checks the immediate result. Await the flags first and filter by index, bounding concurrency for large inputs.[^lab]

**Predict ["10","10","10"].map(parseInt). Why does it produce 10, NaN and 2?** map passes the index as the second argument. parseInt interprets it as the radix. Wrap it in a one-argument callback with an explicit base.[^lab]

### Try it before reading the answer

Return the first open id without allocating a list.

> [!example]- One way to check your solution
> Use jobs.find(j => j.open)?.id. Test no match, an id of zero and an early match with a counted predicate.

> [!ai] Verified on 2026-12-15
> The new runnable example passed on Node 26.15.0 with strict JavaScript checking in TypeScript 7.0.2. Browser support comes from documentation.

## Check yourself

> [!question]- Which method answers whether any job is open?
> some stops at the first truthy predicate. Use find to retrieve the actual row.

> [!question]- Why does an async filter keep closed jobs?
> A promise is truthy. filter checks the immediate result. Await the flags first and filter by index, bounding concurrency for large inputs.

## Related

[[_JavaScript|JavaScript]] · [[JavaScript Operators and Destructuring]]

[^lab]: [[src 2026-12-15 javascript language and runtimes]] — MDN Array reference and indexed collections. The job-feed constraints and exercises are teaching examples.

> [!lesson-nav] JavaScript · 15 of 62
> [[JavaScript Operators and Destructuring|← Previous]] · [[_JavaScript|Topic map]] · [[JavaScript Implementing Map Filter and Find|Next → Implementing Map Filter and Find]]
