---
type: concept
status: draft
sources: ["[[src 2026-12-15 javascript language and runtimes]]", "[[src 2026-12-15 javascript libraries]]"]
created: 2026-12-15
updated: 2026-12-15
verified:
review_after: 2027-06-15
generated_by: "gpt-6.3-astra · medium · Codex (T3 Code)"
levels: [junior, mid, senior]
aliases: []
tags: [javascript, enriched, concept]
---

# JavaScript P Limit and Task Queues

> [!abstract] Job feed
> The dashboard requests one summary per employer. Use a shared limit across independent callers without exposing the queue implementation.

## Design and behavior

**What should be passed to the limiter?** Pass a function that starts work when admitted. An already running promise cannot be unstarted.

Install with npm install p-limit@7.3.3. Pass limit a function and optional arguments. activeCount and pendingCount expose current pressure. limit.map collects batch results. Adjust concurrency for subsequent admissions. Compare the small native worker loop in [[JavaScript Concurrency and Backpressure]]. No separate p-limit topic yet.

A single limiter instance defines one shared budget. Creating one per component multiplies the allowed work. Use separate budgets intentionally for unrelated services. A queue is useful for finite batches. Prefer pull-based consumption for unbounded input.[^lab]

### What does p-limit clearQueue do to an active request? #level/mid

It discards work waiting for admission. Active operations keep running and need their own cancellation mechanism.[^lab]

```mermaid
flowchart LR
  A["Task factories"] --> B["Admission limit"] --> C["Settled tasks"]
```
*Task factories → Admission limit → Settled tasks in the example below.*[^lab]

Use `src/limiter.mjs` for this isolated job-feed exercise. Run `node src/limiter.mjs`.

```js
import assert from "node:assert/strict"
import pLimit from "p-limit"
const limit=pLimit({concurrency:1,rejectOnClear:true})
const gate=Promise.withResolvers()
const running=limit(()=>gate.promise)
const queued=limit(async()=>42)
assert.equal(limit.pendingCount,1)
const rejected=assert.rejects(queued,{name:"AbortError"})
limit.clearQueue() // affects only waiting work
gate.resolve("done")
await rejected
assert.equal(await running,"done")
```

### What can break #level/senior

**Why enable rejectOnClear?** In this version the default can leave returned promises for discarded jobs unsettled. Opt into rejection when callers await those promises.[^lab]

**How can a limiter deadlock?** A running task holding the only slot can await another task queued on the same limiter. Release the slot before nesting work or use a separate appropriate budget.[^lab]

### Try it before reading the answer

Use two separate limiters with concurrency one.

> [!example]- One way to check your solution
> Both can run one task simultaneously. Share the same limiter to enforce a combined budget of one.

> [!ai] Verified on 2026-12-15
> The new runnable example passed on Node 26.15.0 with strict JavaScript checking in TypeScript 7.0.2. Browser support comes from documentation.

## Check yourself

> [!question]- What should be passed to the limiter?
> Pass a function that starts work when admitted. An already running promise cannot be unstarted.

> [!question]- Why enable rejectOnClear?
> In this version the default can leave returned promises for discarded jobs unsettled. Opt into rejection when callers await those promises.

## Related

[[_JavaScript|JavaScript]] · [[JavaScript Axios and Native Fetch]]

[^lab]: [[src 2026-12-15 javascript language and runtimes]] · [[src 2026-12-15 javascript libraries]] — package · p-limit 7.3.3 API, queue clearing and promise composition. The job-feed constraints and exercises are teaching examples.

> [!lesson-nav] JavaScript · 50 of 62
> [[JavaScript Axios and Native Fetch|← Previous]] · [[_JavaScript|Topic map]] · [[JavaScript Vitest and Native Testing|Next → Vitest and Native Testing]]
