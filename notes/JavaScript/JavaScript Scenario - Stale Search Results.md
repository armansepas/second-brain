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
uses: ["[[JavaScript Fetch and Cancellation]]", "[[JavaScript Concurrency and Backpressure]]"]
levels: [junior, mid, senior]
aliases: []
tags: [javascript, enriched, scenario]
---

# JavaScript Scenario - Stale Search Results

> [!abstract] Your task
> A search for js finishes after javascript and replaces its results. Reproduce this without timers.

## Clarify the contract

Should older successes ever be visible? Here only the latest submission owns results, errors and the spinner.

Try it in `src/stale.mjs` before opening the solution. Run `node src/stale.mjs`. Write a failing assertion first.

## Options #level/mid

Canceling obsolete work can save network and parsing cost. A generation check also handles loaders that ignore abort. Combine them in a real client.[^1]

## Build and test #level/senior

Increment the generation before starting work. Keep the local ticket across await. Publish only if it still matches. Run the same check in catch and finally.[^1]

> [!example]- Compare your implementation
> ```js
> import assert from "node:assert/strict"
> let current=0, visible=""
> /** @param {Promise<string>} result */
> async function show(result) {
>   const ticket=++current
>   const value=await result
>   if (ticket===current) visible=value // ownership check
> }
> const slow=Promise.withResolvers()
> const first=show(slow.promise)
> await show(Promise.resolve("javascript"))
> slow.resolve("js")
> await first
> assert.equal(visible,"javascript")
> ```

## Code review

Remove the guard. The older result overwrites the new one even though each promise behaved correctly.

## Say it in 30 seconds

Here only the latest submission owns results, errors and the spinner. Increment the generation before starting work. Keep the local ticket across await. Publish only if it still matches. Run the same check in catch and finally.

## Check yourself

> [!question]- How do you prevent an obsolete failure from hiding current content?
> Guard every state change with the same generation. Cancel obsolete work for efficiency and use the generation check for correctness.

> [!question]- Which assumption would change your design?
> Canceling obsolete work can save network and parsing cost. A generation check also handles loaders that ignore abort. Combine them in a real client.

> [!ai] Verified on 2026-12-15
> The new runnable example passed on Node 26.15.0 with strict JavaScript checking in TypeScript 7.0.2. Browser support comes from documentation.

## Related

[[JavaScript Fetch and Cancellation]] · [[JavaScript Concurrency and Backpressure]] · [[_JavaScript|JavaScript]]

[^1]: [[JavaScript Fetch and Cancellation]] and [[JavaScript Concurrency and Backpressure]] for the underlying behavior. [[src 2026-12-15 javascript language and runtimes]] · [[src 2026-12-15 javascript algorithms]] · [[src 2026-12-15 javascript libraries]].

> [!lesson-nav] JavaScript · 52 of 62
> [[JavaScript Vitest and Native Testing|← Previous]] · [[_JavaScript|Topic map]] · [[JavaScript Scenario - Importing Sparse Salaries|Next → Scenario - Importing Sparse Salaries]]
