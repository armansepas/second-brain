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

# JavaScript Vitest and Native Testing

> [!abstract] Job feed
> A debounce test sometimes passes on a laptop and fails in CI. Control time instead of sleeping for the guessed delay.

## Design and behavior

**What should a trailing debounce test assert for two quick keystrokes?** Nothing is published before the quiet period. Exactly the final query is published at the deadline.

Use node:test with node:assert/strict for a lightweight Node suite. Vitest offers a runner, expectations, mocks, spies and fake timers. Install with npm install -D vitest@5.1.2. No separate Vitest topic yet.

A unit test isolates the decision, an integration test checks the real adapter, and a regression test preserves a previously failing input. Prefer a fake dependency for deterministic scheduling. Keep a real HTTP test for response semantics.[^lab]

### Why test a 100 ms debounce at 99 ms as well as 100 ms? #level/mid

A test that checks only eventual output can pass even if the implementation fires too soon.[^lab]

```mermaid
flowchart LR
  A["Arrange"] --> B["Advance clock"] --> C["Assert observable behavior"]
```
*Arrange → Advance clock → Assert observable behavior in the example below.*[^lab]

Use `src/timers.test.mjs` for this isolated job-feed exercise. Run `npx vitest run src/timers.test.mjs`.

```js
import assert from "node:assert/strict"
import {it,vi,afterEach} from "vitest"
afterEach(()=>{vi.useRealTimers();vi.restoreAllMocks()})
it("publishes only the final query",async()=>{
  vi.useFakeTimers()
  const publish=vi.fn()
  let timer
  for (const q of ["j","js"]) {
    clearTimeout(timer)
    timer=setTimeout(()=>publish(q),100)
  }
  await vi.advanceTimersByTimeAsync(99)
  assert.equal(publish.mock.calls.length,0)
  await vi.advanceTimersByTimeAsync(1)
  assert.deepEqual(publish.mock.calls,[["js"]])
})
```

### What can break #level/senior

**What do fake timers fail to simulate?** Advancing a simulated clock does not exercise real network scheduling, browser rendering or CPU contention. Keep focused integration tests.[^lab]

**Why restore timers after failures too?** Fake clocks and spies affect other tests in the same environment. An afterEach hook restores shared state even when an assertion fails.[^lab]

### Try it before reading the answer

Delete the clearTimeout line.

> [!example]- One way to check your solution
> Both callbacks fire at the boundary and the exact calls assertion fails. That mutation checks the test can catch a real regression.

> [!ai] Verified on 2026-12-15
> The new runnable example passed on Node 26.15.0 with strict JavaScript checking in TypeScript 7.0.2. Browser support comes from documentation.

## Check yourself

> [!question]- What should a trailing debounce test assert for two quick keystrokes?
> Nothing is published before the quiet period. Exactly the final query is published at the deadline.

> [!question]- What do fake timers fail to simulate?
> Advancing a simulated clock does not exercise real network scheduling, browser rendering or CPU contention. Keep focused integration tests.

## Related

[[_JavaScript|JavaScript]] · [[JavaScript P Limit and Task Queues]]

[^lab]: [[src 2026-12-15 javascript language and runtimes]] · [[src 2026-12-15 javascript libraries]] — package · Vitest 5.1.2 mocks, fake timers and node:test. The job-feed constraints and exercises are teaching examples.

> [!lesson-nav] JavaScript · 51 of 62
> [[JavaScript P Limit and Task Queues|← Previous]] · [[_JavaScript|Topic map]] · [[JavaScript Scenario - Stale Search Results|Next → Scenario - Stale Search Results]]
