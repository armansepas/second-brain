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

# JavaScript Concurrency and Backpressure

> [!abstract] Job feed
> The feed can request a hundred company summaries. Bound active work without serializing every request.

## Design and behavior

**Why does Promise.all not limit concurrency?** It observes its inputs. Work usually starts when the async functions are called during mapping.

Hand workers lazy tasks. Calling all loaders before passing their promises to a limiter already starts the work. A cursor claimed synchronously before await assigns each index once within this agent.

A concurrency limit caps active calls. A rate limit caps starts over time. Backpressure slows the producer when consumers fall behind. An eager array of queued tasks can still exhaust memory. Pull from an async iterator for an unbounded source.[^lab]

### How can a worker pool preserve input order when calls finish out of order? #level/mid

Record each result at the claimed input index. Completing out of order no longer changes output position.[^lab]

```mermaid
flowchart LR
  A["Pending ids"] --> B["Bounded workers"] --> C["Ordered results"]
```
*Pending ids → Bounded workers → Ordered results in the example below.*[^lab]

Use `src/pool.mjs` for this isolated job-feed exercise. Run `node src/pool.mjs`.

```js
import assert from "node:assert/strict"
/** @param {number[]} ids @param {number} limit @param {(n:number)=>Promise<number>} load */
async function pool(ids,limit,load) {
  if (!Number.isSafeInteger(limit)||limit<1) throw new RangeError()
  let next=0
  const out=Array(ids.length)
  async function run(){
    while (next<ids.length) {
      const i=next++ // claim before yielding
      out[i]=await load(ids[i])
    }
  }
  await Promise.all(Array.from({length:Math.min(limit,ids.length)},run))
  return out
}
assert.deepEqual(await pool([3,1,2],2,async x=>2*x),[6,2,4])
```

### What can break #level/senior

**Why can async workers in one agent safely claim a shared index with next++ before awaiting?** A single agent runs the check and increment without an await between them. Moving a yield into that gap can give multiple workers the same index.[^lab]

**Can a concurrency limit prevent overload by itself?** Fast completions can still exceed a per-second quota. An unbounded waiting queue can still exhaust memory. Control rate and admission separately.[^lab]

### Try it before reading the answer

Make worker one reject while another is pending.

> [!example]- One way to check your solution
> The outer promise rejects but peers continue. Share a stop flag or cancellation signal and guard new claims if failure should stop scheduling.

> [!ai] Verified on 2026-12-15
> The new runnable example passed on Node 26.15.0 with strict JavaScript checking in TypeScript 7.0.2. Browser support comes from documentation.

## Check yourself

> [!question]- Why does Promise.all not limit concurrency?
> It observes its inputs. Work usually starts when the async functions are called during mapping.

> [!question]- Why can async workers in one agent safely claim a shared index with next++ before awaiting?
> A single agent runs the check and increment without an await between them. Moving a yield into that gap can give multiple workers the same index.

## Related

[[_JavaScript|JavaScript]] · [[JavaScript Measuring Performance]]

[^lab]: [[src 2026-12-15 javascript language and runtimes]] — MDN async functions, promise composition and iterators. The job-feed constraints and exercises are teaching examples.

> [!lesson-nav] JavaScript · 27 of 62
> [[JavaScript Fetch and Cancellation|← Previous]] · [[_JavaScript|Topic map]] · [[JavaScript Retry and Cancellation Policy|Next → Retry and Cancellation Policy]]
