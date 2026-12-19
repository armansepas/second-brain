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

# JavaScript Retry and Cancellation Policy

> [!abstract] Job feed
> A flaky page request should recover. A canceled search should disappear immediately. Decide who owns the total deadline.

## Design and behavior

**What does a retry budget count?** An attempt budget counts the initial call too. Three attempts permit two retries.

Retry only operations whose semantics allow replay. An HTTP status is a product decision. Honor server retry guidance, cap attempts and delay, and add jitter so clients do not synchronize. Parse and validation failures usually require different input.

The exercise injects the wait function so tests need no real clock. In production make the wait abortable too. Pass a combined deadline and caller signal to every attempt.[^lab]

### Why return await inside the try? #level/mid

Await converts a later rejection into a throw inside the catch boundary. Returning the promise directly lets that rejection escape this handler.[^lab]

```mermaid
flowchart LR
  A["Attempt"] --> B["Classify failure"] --> C["Retry or stop"]
```
*Attempt → Classify failure → Retry or stop in the example below.*[^lab]

Use `src/retry.mjs` for this isolated job-feed exercise. Run `node src/retry.mjs`.

```js
import assert from "node:assert/strict"
/** @param {()=>Promise<number>} read @param {(ms:number)=>Promise<void>} wait */
async function retry(read,wait) {
  for (let attempt=0;;attempt++) {
    try { return await read() }
    catch (err) {
      if (err!==503 || attempt>=2) throw err // synthetic status
      await wait(100*2**attempt)
    }
  }
}
let calls=0
const delays=new Set()
assert.equal(await retry(async()=>{if (++calls<3) throw 503;return 7},
  async ms=>{delays.add(ms)}),7)
assert.deepEqual([...delays],[100,200])
```

### What can break #level/senior

**Why avoid retrying every timeout?** A timeout does not establish whether the server applied a write. Require replay-safe semantics or server-side deduplication before repeating it.[^lab]

**How can independent per-attempt timeouts violate an SLA?** Attempts and waits accumulate. Carry one overall deadline through calls and backoff, and stop starting work when its budget is exhausted.[^lab]

### Try it before reading the answer

Simulate a 400 and count calls.

> [!example]- One way to check your solution
> One call and no wait. Then simulate three 503s. Expect two waits and the final error propagated.

> [!ai] Verified on 2026-12-15
> The new runnable example passed on Node 26.15.0 with strict JavaScript checking in TypeScript 7.0.2. Browser support comes from documentation.

## Check yourself

> [!question]- What does a retry budget count?
> An attempt budget counts the initial call too. Three attempts permit two retries.

> [!question]- Why avoid retrying every timeout?
> A timeout does not establish whether the server applied a write. Require replay-safe semantics or server-side deduplication before repeating it.

## Related

[[_JavaScript|JavaScript]] · [[JavaScript Concurrency and Backpressure]]

[^lab]: [[src 2026-12-15 javascript language and runtimes]] — MDN AbortSignal, Fetch and promise rejection. The job-feed constraints and exercises are teaching examples.

> [!lesson-nav] JavaScript · 28 of 62
> [[JavaScript Concurrency and Backpressure|← Previous]] · [[_JavaScript|Topic map]] · [[JavaScript Memory and Resource Lifetimes|Next → Memory and Resource Lifetimes]]
