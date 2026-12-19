---
type: concept
status: draft
sources: ["[[src 2026-11-30 programming-fundamentals docs]]"]
created: 2026-11-30
updated: 2026-11-30
verified:
review_after: 2027-05-30
generated_by: "claude-opus-5-5 · high · Claude Code (T3 Code)"
levels: [junior, mid]
aliases: [testing, unit test, integration test, end-to-end test, test pyramid, property-based testing, test double, fake, oracle]
tags: [programming-fundamentals, testing]
---

# Programming Fundamentals Testing Basics

> [!abstract] In one breath
> A test is code that runs your code and checks the answer, so you find out in seconds, not from users, when a change breaks something. Write mostly fast **unit tests** of small pieces, fewer **integration tests** across pieces, and a handful of **end-to-end** tests (the *test pyramid*).
> Three techniques give a lot of confidence per line: test **edge cases** explicitly, compare against a slow-but-obvious **oracle** on many random inputs, and swap I/O for **test doubles** behind an interface.

## The story

The salary filter's binary search shipped with an off-by-one: jobs paying *exactly* the minimum were missing. Nobody noticed for a week, because the manual check used round numbers that didn't hit the boundary.
Later, a refactor of the alert sender silently stopped emailing Slack-less users.
Both bugs were cheap to catch with the right test, and expensive to catch in production.

## The picture

```mermaid
flowchart TD
  E2E["End-to-end / UI<br/>few · slow · brittle · realistic"]
  INT["Integration / service (API, DB)<br/>some"]
  UNIT["Unit<br/>many · fast · precise"]
  E2E --- INT --- UNIT
```
*The test pyramid: many low-level unit tests, fewer broad tests. It's a heuristic by Mike Cohn, popularised by Martin Fowler, and Fowler notes it assumes broad tests are slow and brittle.*[^1]

## How it works

### 1. Anatomy of a unit test
A **unit test** checks one small piece (a function, a class) in isolation, in milliseconds. Node ships a stable runner, `node:test`.[^2] Run it with `node --test` (see [[Node Backend Testing]]).

**In the salary filter** (`test/search.test.ts`):
```ts
import { test } from "node:test"
import assert from "node:assert/strict"
import { lowerBound } from "../src/search.ts"

test("lowerBound finds the first salary >= target", () => {
  const salaries = [50_000, 60_000, 60_000, 90_000]  // arrange: the input
  const i = lowerBound(salaries, 60_000)             // act: one call
  assert.equal(i, 1)                                 // assert: the FIRST 60k, index 1
})
```

> [!ai] Added context, not from a source
> **Arrange, act, assert** is a widely used shape for a test body. One behaviour per test, and a name that reads like a requirement, so a failure message tells you what broke without opening the file.

### 2. Edge cases: where the bugs live
Off-by-one bugs sit at the boundaries: empty input, one item, a value below everything or above everything, duplicates, the exact limit.
```ts
test("lowerBound edge cases: empty, below all, above all", () => {
  assert.equal(lowerBound([], 1), 0)
  assert.equal(lowerBound([5, 6], 1), 0)
  assert.equal(lowerBound([5, 6], 9), 2)   // "after everything" is a valid answer
})
```

### 3. Oracles and random inputs (property-based style)
An **oracle** is a slow implementation that is obviously correct. Generate hundreds of random inputs and check that the fast code agrees with it. This finds the cases you didn't think to write.
```ts
test("property: countInRange agrees with a linear scan on 500 random inputs", () => {
  const r = rng(1)                                                  // seeded → failures are reproducible
  for (let run = 0; run < 500; run++) {
    const xs = Array.from({ length: Math.floor(r() * 50) }, () => Math.floor(r() * 100)).sort((a, b) => a - b)
    const min = Math.floor(r() * 100), max = min + Math.floor(r() * 30)
    const oracle = xs.filter((x) => x >= min && x <= max).length    // obviously right, O(n)
    assert.equal(countInRange(xs, min, max), oracle, `xs=${xs} min=${min} max=${max}`)
  }
})
```
The same trick checks all three hand-written sorts against the built-in sort in [[Programming Fundamentals Searching and Sorting]].

### 4. Testing performance claims
Big-O claims can be tested too, by counting operations instead of timing them, which is deterministic and CI-safe.
```ts
test("complexity: binary search takes at most ceil(log2(n+1)) steps", () => {
  for (const n of [1, 10, 1_000, 1_000_000]) {
    const ops = { count: 0 }
    lowerBound(Array.from({ length: n }, (_, i) => i), n - 1, ops)
    assert.ok(ops.count <= Math.ceil(Math.log2(n + 1)), `n=${n} took ${ops.count}`)
  }
})
```

### 5. Test doubles: replace I/O behind an interface
A unit test shouldn't send email. If the code depends on an interface (Dependency Inversion, see [[Programming Fundamentals SOLID and Clean Code]]), a test passes a **fake**: a tiny in-memory implementation that records what happened.
```ts
test("sendJobAlerts with a fake notifier: no network, deterministic", async () => {
  const sent: string[] = []
  const fake: Notifier = { canReach: () => true, send: async (u: User) => { sent.push(u.email); return "ok" } }
  await sendJobAlerts(makeJobs(20), [{ email: "ada@example.com", tags: ["go"] }], [fake])
  assert.deepEqual(sent, ["ada@example.com"])
})
```
`node:test` also has built-in mocks and fake timers. Prefer a plain fake when the interface is small.

### 6. Integration and end-to-end tests
**Integration tests** check pieces together: the real HTTP server and a real (test) database. **End-to-end tests** drive the whole app through the UI. They catch wiring bugs that unit tests can't, but Fowler calls UI-level end-to-end tests "brittle, expensive to write, and time consuming to run".[^1]
His rule for bugs found there: "before fixing a bug exposed by a high level test, you should replicate the bug with a unit test."[^1] The off-by-one from the story gets a unit test first, then the fix.

## Comparison

| | Unit | Integration | End-to-end |
|---|---|---|---|
| Scope | one function or class | several modules, real DB/HTTP | the whole app via the UI |
| Speed | ms | 10s–100s of ms | seconds |
| Breaks when | that unit's behaviour changes | wiring or contracts change | almost anything changes |
| Finds | logic bugs, edge cases | integration bugs | "does the product work at all?" |

> [!quote] On the pyramid's shape
> Fowler: "Some writers argue that the pyramid isn't a good test distribution, preferring more integration tests and few unit tests. But difference is probably illusory due to different definitions of “unit test”."[^1]

## Gotchas

> [!warning] Random tests must be reproducible
> Use a seeded generator (`rng(1)`) and put the failing input in the assertion message. A failure you can't replay is a failure you can't fix.

> [!warning] Don't assert on wall-clock time in CI
> Timings vary with machine load. Count operations (as above) or keep benchmarks separate from tests.

## Check yourself

> [!question]- What's an oracle, and why is it useful?
> A simple, obviously correct (often slow) implementation. Comparing the fast code against it on many random inputs finds bugs in cases you didn't think to write.

> [!question]- A Playwright test found a bug. What do you do before fixing it?
> Write a unit test that reproduces it, then fix the code. The cheap test keeps the bug from coming back.

> [!question]- Why does depending on a `Notifier` interface make the alert code easier to test?
> The test passes a fake implementation, so there's no network, no SMTP server and no flakiness, and it can check exactly what was sent.

> [!ai] Verified (2026-11-30, Node 26.13.1, TypeScript 7.0.2)
> All four test files (`test/search.test.ts`, `test/sort.test.ts`, `test/structures.test.ts`, `test/dp-errors.test.ts`) pass `tsc --strict` and `node --test test/`: **20 tests, 20 pass, 0 fail**. They are the verification suite for every note in this topic. The snippets above are copied from those files, with the `rng` and `countInRange` imports left out.

## Related

[[Node Backend Testing]] · [[Go Testing and Tooling]] · [[Programming Fundamentals SOLID and Clean Code]] · [[Programming Fundamentals Error Handling]] · [[_Code Quality|Code Quality]]

[^1]: [[src 2026-11-30 programming-fundamentals docs]]: Martin Fowler, *TestPyramid* (2012)
[^2]: [[src 2026-11-30 programming-fundamentals docs]]: Node.js test runner docs (v26.13.1)

> [!lesson-nav] Programming Fundamentals · 14 of 14
> [[Programming Fundamentals Concurrency and Parallelism|← Previous]] · [[_Programming Fundamentals|Topic map]] · [[_Git|Next → Git]]
