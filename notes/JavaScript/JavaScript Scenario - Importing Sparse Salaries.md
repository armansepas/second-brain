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
uses: ["[[JavaScript Implementing Array Methods]]", "[[JavaScript Values and Types]]"]
levels: [junior, mid, senior]
aliases: []
tags: [javascript, enriched, scenario]
---

# JavaScript Scenario - Importing Sparse Salaries

> [!abstract] Your task
> An import shows the right total but the wrong average. Some rows have no salary and zero is legal.

## Clarify the contract

Does missing mean zero or unknown? Exclude unknown rows and include an actual zero.

Try it in `src/holes.mjs` before opening the solution. Run `node src/holes.mjs`. Write a failing assertion first.

## Options #level/mid

Dividing by length counts holes. Filtering by truthiness drops zero. Maintain a count beside the sum to avoid an intermediate filtered list.[^1]

## Build and test #level/senior

Visit only finite numeric values. Update both fields together. Return null on no observations so the display can distinguish no data from zero.[^1]

> [!example]- Compare your implementation
> ```js
> import assert from "node:assert/strict"
> /** @param {(number|undefined)[]} xs */
> function average(xs) {
>   let n=0,total=0
>   for (const x of xs) {
>     if (typeof x!=="number" || !Number.isFinite(x)) continue
>     n++;total+=x
>   }
>   return n?total/n:null
> }
> assert.equal(average([0,,10,undefined]),5)
> assert.equal(average(Array(4)),null)
> ```

## Code review

An empty import returning zero fabricates an observation. Store the count if later combining page averages.

## Say it in 30 seconds

Exclude unknown rows and include an actual zero. Visit only finite numeric values. Update both fields together. Return null on no observations so the display can distinguish no data from zero.

## Check yourself

> [!question]- How do you merge averages of unequal pages?
> Keep each sum and count. Divide the combined sum by the combined count. An unweighted mean of page means gives small pages too much influence.

> [!question]- Which assumption would change your design?
> Dividing by length counts holes. Filtering by truthiness drops zero. Maintain a count beside the sum to avoid an intermediate filtered list.

> [!ai] Verified on 2026-12-15
> The new runnable example passed on Node 26.15.0 with strict JavaScript checking in TypeScript 7.0.2. Browser support comes from documentation.

## Related

[[JavaScript Implementing Array Methods]] · [[JavaScript Values and Types]] · [[_JavaScript|JavaScript]]

[^1]: [[JavaScript Implementing Array Methods]] and [[JavaScript Values and Types]] for the underlying behavior. [[src 2026-12-15 javascript language and runtimes]] · [[src 2026-12-15 javascript algorithms]] · [[src 2026-12-15 javascript libraries]].

> [!lesson-nav] JavaScript · 53 of 62
> [[JavaScript Scenario - Stale Search Results|← Previous]] · [[_JavaScript|Topic map]] · [[JavaScript Scenario - Duplicate Jobs Across Pages|Next → Scenario - Duplicate Jobs Across Pages]]
