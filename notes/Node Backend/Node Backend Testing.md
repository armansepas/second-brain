---
type: howto
status: draft
sources: ["[[src 2026-11-29 node-backend docs]]"]
created: 2026-11-29
updated: 2026-11-29
verified:
review_after: 2027-05-29
generated_by: "claude-opus-5-5 · high · Claude Code (T3 Code)"
levels: [junior, mid]
aliases: [node:test, node --test, Node test runner, mock.fn, mock.timers, testing an HTTP server]
tags: [node, backend, testing]
---

# Node Backend Testing

> [!abstract] In one breath
> `node:test` is Node's built-in, stable test runner: `node --test` finds `*.test.ts` files, runs each in its own process, and comes with mocks, fake timers and coverage. Test an API by starting the real server on port 0 and calling it with `fetch`.

## The story

The job board API has routes, middleware and a partner importer, and each change risks breaking the 404 format or the request-id header.
You want tests that start the real server, send real HTTP, and run in under a second with **zero test dependencies**: no Jest, no Vitest, no supertest.
Node 26 ships all of that.

## The picture

```mermaid
sequenceDiagram
  participant R as node --test
  participant F as test/app.test.ts (child process)
  participant S as createServer() on port 0
  R->>F: spawn one process per test file
  F->>S: before(): listen(0)
  F->>S: fetch(base + '/jobs/nope')
  S-->>F: 404 JSON
  F->>F: assert.deepEqual(…)
  F->>S: after(): server.close()
  F-->>R: exit code 0 = pass
```
*Each file is isolated in its own process; inside a file, `before`/`after` hooks own the server's lifecycle.*[^1]

## How it works

### 1. Write and run a test
**Pattern:**
```ts
import { test } from 'node:test'          // only works with the node: prefix
import assert from 'node:assert/strict'

test('adds', () => {
  assert.equal(1 + 1, 2)                  // throws → the test fails
})
test('async works too', async () => {
  assert.ok(await Promise.resolve(true))  // a rejected promise → the test fails
})
```
`node --test` with no arguments runs files such as `**/*.test.ts`, `**/*-test.js`, `**/test/**/*.ts` (TypeScript patterns included unless `--no-strip-types`).[^1] `describe`/`it` are aliases for grouping.[^1]

### 2. Test the real server
**In the job board API** (`test/app.test.ts`, next to `src/`, picked up by the `test/**` pattern):
```ts
describe('jobs API', () => {
  const server = createServer()
  let base = ''

  before(async () => {
    await new Promise<void>((resolve) => server.listen(0, resolve))     // 0 = any free port
    base = `http://localhost:${(server.address() as AddressInfo).port}`
  })
  after(() => new Promise<void>((resolve) => server.close(() => resolve())))

  it('answers 404 JSON for an unknown job', async () => {
    const res = await fetch(`${base}/jobs/nope`)
    assert.equal(res.status, 404)
    assert.deepEqual(await res.json(), { error: { code: 'NOT_FOUND', message: 'Job nope not found' } })
  })

  it('echoes the caller request id', async () => {
    const res = await fetch(`${base}/health`, { headers: { 'x-request-id': 'req-42' } })
    assert.equal(res.headers.get('x-request-id'), 'req-42')
  })
})
```
*Why port 0:* the OS picks a free port, so tests never clash with a running dev server or with each other.
*Why `createServer()` and not `main.ts`:* `app.ts` builds the server without listening, reading env or installing signal handlers. The test controls all three.

### 3. Mocks
`mock.fn()` makes a spy; `t.mock.method(obj, 'name', impl)` replaces a method for **one test**: mocks made through the test context `t` are restored automatically when the test finishes.[^2]
```ts
it('skips the rest when a middleware does not call next()', async () => {
  const handler = mock.fn()                               // records every call
  await compose([() => {}, handler])({} as Context)
  assert.equal(handler.mock.callCount(), 0)
})

it('turns a non-2xx answer into a 502 HttpError', async (t) => {
  t.mock.method(globalThis, 'fetch', async () => new Response('boom', { status: 500 }))
  await assert.rejects(fetchPartnerJobs('https://partner.example/feed'), { name: 'HttpError', status: 502 })
})
```

### 4. Fake timers
`t.mock.timers` replaces `setTimeout` and friends with a clock you move by hand.[^2]
```ts
test('a retry fires after 30 s without waiting 30 s', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  const retry = t.mock.fn()
  setTimeout(retry, 30_000)
  t.mock.timers.tick(29_999)
  assert.equal(retry.mock.callCount(), 0)
  t.mock.timers.tick(1)
  assert.equal(retry.mock.callCount(), 1)
})
```

### 5. Useful flags

| Command | Does |
|---|---|
| `node --test` | run all matching files, one child process each[^1] |
| `node --test "test/**/*.test.ts"` | only these files (quote the glob)[^1] |
| `node --test --watch` | re-run on change (experimental)[^3] |
| `node --test --test-reporter=dot` | compact output[^1] |
| `node --test --experimental-test-coverage` | line / branch / function coverage (still **experimental**)[^1] |

Real summary for this project: `ℹ tests 8 · ℹ pass 8 · ℹ fail 0`, coverage over `src/`: 90.93 % lines, 73.17 % branches, 75.61 % functions.

## Use it when / skip it when

| Use `node:test` when | Reach for Vitest (*no topic yet*) when |
|---|---|
| backend code, scripts, packages running on Node | you test browser/React code, need JSX, or want Vite's transform pipeline |

> [!ai] Added context, not from a source
> The comparison with Vitest is general knowledge, not from the Node docs, and Vitest was not tried here.

## Gotchas

> [!warning] Logs in the test output
> The job board logger writes every request to stdout, which shows up between test results. `test/app.test.ts` starts with a top-level `before(() => setLogLevel('error'))` to quiet it.

> [!warning] Close what you open
> A server or timer left open keeps the test file's process alive, so the run hangs. Close servers in `after`, and prefer `t.mock` (auto-restored) over the global `mock` for per-test replacements.[^2]

> [!warning] Type stripping applies to tests too
> Test files are run the same way as app files: no `enum`, `import type` for types ([[Node Backend Modules and TypeScript]]).

## Check yourself

> [!question]- Why `listen(0)` in tests?
> Port 0 asks the OS for any free port, so parallel test files and a running dev server never collide. Read the real port from `server.address()`.

> [!question]- What's the difference between `mock.method` and `t.mock.method`?
> `t.mock` belongs to that test and is restored automatically when it ends; the top-level `mock` stays until you restore it.

> [!ai] Verified (2026-11-29, Node 26.13.1, TypeScript 7.0.2)
> `test/app.test.ts` (7 tests) and `test/timers.test.ts` (1 test) type-check and pass with `node --test`. The coverage numbers and the dot reporter are from real runs (coverage measured before the `setLogLevel` hook was added). With the hook, the run printed no log lines. `--watch` was not tried, and the docs still mark test-runner watch mode as experimental.

## Related

[[Node Backend HTTP Server]] · [[Node Backend Middleware]] · [[Node Backend Fetch]] · [[_Code Quality|Code Quality]] · [[_TypeScript|TypeScript]]

[^1]: [[src 2026-11-29 node-backend docs]]: test (intro, Running tests from the command line, Test runner execution model, `describe()`/`it()`, Collecting code coverage, Test reporters)
[^2]: [[src 2026-11-29 node-backend docs]]: test (Mocking, Timers, `MockTracker`); learn "Mocking in tests"
[^3]: [[src 2026-11-29 node-backend docs]]: test (Watch mode)

> [!lesson-nav] Node Backend · 12 of 12
> [[Node Backend Fetch|← Previous]] · [[_Node Backend|Topic map]] · [[_Auth Concepts|Next → Auth Concepts]]
