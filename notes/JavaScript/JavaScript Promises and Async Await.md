---
type: concept
status: draft
sources: ["[[src 2026-12-15 javascript language and runtimes]]", "[[src 2026-11-29 javascript docs]]"]
created: 2026-11-29
updated: 2026-12-15
verified:
review_after: 2027-05-29
generated_by: "claude-opus-5-5 · high · Claude Code (T3 Code)"
levels: [junior, mid, senior]
aliases: [promises, async await, Promise.all, Promise.allSettled, Promise.any, Promise.race, Promise.withResolvers, Promise.try, Array.fromAsync, fetch, sequential vs parallel]
tags: [enriched, javascript, language, async]
---

# JavaScript Promises and Async Await

> [!abstract] In one breath
> A **promise** is an object for a result that isn't ready yet: it starts *pending*, then becomes *fulfilled* with a value or *rejected* with an error. `async`/`await` lets you write promise code top to bottom. The big skill is knowing **what must wait** (one call needs another's result) and **what can run together** (`Promise.all`).

## The story

The job detail page needs the job, its company, and the logos of three similar companies.
The first version awaits each call in turn, so the page waits for the sum of all calls (94 ms in the test below, instead of 33 ms).
It also shows a blank page on a 404, because `fetch` treats a 404 as success, and one slow endpoint hangs the whole page.

## The picture

```mermaid
stateDiagram-v2
  [*] --> pending: fetch() / new Promise
  pending --> fulfilled: resolve(value)
  pending --> rejected: reject(error) or throw
  fulfilled --> [*]: .then(onFulfilled) / await gives the value
  rejected --> [*]: .catch(onRejected) / await throws
```
*A promise settles once, and only once. Handlers attached after it settled still run, so there's no race.*[^1]

## How it works

### 1. Consuming a promise
"A Promise is an object representing the eventual completion or failure of an asynchronous operation."[^2]
`.then()` returns a **new** promise, so calls chain. If a callback returns a promise, the chain waits for it.[^2]
```js
getJSON(`${baseUrl}/jobs/j2`)
  .then((job) => job.title)          // return a value → next .then gets it
  .then((t) => t.toUpperCase())      // "BACKEND ENGINEER"
  .catch((err) => showError(err))    // one catch for any step above (showError: a UI helper)
  .finally(() => hideSpinner())      // runs either way
```

### 2. `async` / `await`
An `async` function **always returns a promise**: its `return` value fulfills it, and an uncaught `throw` rejects it. `await` pauses the function until a promise settles, then gives you the value or throws the error.[^3]

**In the job feed** (`src/api.js`: every network call in one file, so error handling and base URLs live in one place)
```js
export async function getJSON(url, { signal } = {}) {
  const res = await fetch(url, { signal })
  if (!res.ok) throw new HttpError(res.status, url)   // fetch does NOT reject on 404 or 500
  return res.json()
}
```
"A `fetch()` promise only rejects when the request fails, for example, because of a badly-formed request URL or a network error." For HTTP errors you check `response.ok` yourself.[^4] `HttpError` is defined in [[JavaScript Error Handling]].

### 3. Sequential when it depends, parallel when it doesn't
```js
// Dependent: the company id comes from the job, so wait.
const job = await getJob(baseUrl, "j2")
const company = await getJSON(`${baseUrl}/companies/${job.companyId}`)

// Independent: start all three, then wait once.
const ids = ["c1", "c2", "c3"]
for (const id of ids) await getJSON(`${baseUrl}/companies/${id}`)             // ❌ 94 ms: one after another
const cs = await Promise.all(ids.map((id) => getJSON(`${baseUrl}/companies/${id}`)))  // ✅ 33 ms: together
```
"it's always better to run promises concurrently so that they don't unnecessarily block each other unless one promise's execution depends on another's result."[^2]

### 4. The four combinators
| Method | Settles when | Result | Job feed use |
|---|---|---|---|
| `Promise.all` | all fulfill, or **first** rejects | array of values | job + company + tags, all required |
| `Promise.allSettled` | all settle | `[{ status, value \| reason }]` | similar-jobs widgets: show what loaded |
| `Promise.any` | first **fulfills**; rejects only if all reject (`AggregateError`) | one value | the fastest of two mirror APIs |
| `Promise.race` | first **settles**, either way | that value or error | rarely needed now; see timeouts below |

*Semantics from MDN's Promise reference.*[^1]
When `Promise.all` rejects, "the other operations continue to run, but their outcomes are not available."[^2]
```js
const results = await Promise.allSettled([getJSON(`${baseUrl}/companies/c1`), getJSON(`${baseUrl}/boom`)])
results.map((r) => r.status)   // ["fulfilled", "rejected"]
results[1].reason.message      // "HTTP 500 for http://…/boom"
```

### 5. Timeouts and cancelling
Pass an `AbortSignal` to `fetch`. `AbortSignal.timeout(ms)` aborts with a `TimeoutError` after the given time.[^5]
```js
try {
  await getJSON(`${baseUrl}/slow`, { signal: AbortSignal.timeout(2000) })
} catch (err) {
  if (err.name === "TimeoutError") showToast("The job board is slow right now")   // showToast: the UI's notice helper
  else throw err
}
```

### 6. Newer helpers (ES2024–ES2026)
| Helper | Edition | What it solves |
|---|---|---|
| `Promise.withResolvers()` | ES2024 | get `{ promise, resolve, reject }` without nesting code in `new Promise(…)` |
| `Promise.try(fn, …args)` | ES2025 | run a function that may throw synchronously *or* return a promise, and always get a promise |
| `Array.fromAsync(asyncIterable)` | ES2026 | collect an async iterable (like paginated results) into an array |

*Editions from the ECMA-262 Introduction.*[^6]
```js
const { promise, resolve } = Promise.withResolvers()
confirmButton.addEventListener("click", () => resolve("confirmed"), { once: true })
await promise                                   // waits for the click

await Promise.try(JSON.parse, "{bad")          // rejects with SyntaxError, doesn't throw synchronously
const pages = await Array.fromAsync(jobPages(baseUrl))   // [[j1, j2], [j3, j4]]: see Iterators note
```

## Gotchas

> [!warning] A forgotten `await` gives you a promise, not data
> `const job = getJSON(url); job.title` is `undefined`. Linters (`no-floating-promises` in typescript-eslint) catch this.

> [!warning] `forEach` doesn't wait for async callbacks
> `ids.forEach(async (id) => …)` returns immediately. Use `for…of` with `await` (sequential) or `Promise.all(ids.map(…))` (parallel).

> [!warning] `return promise` inside `try` skips your `catch`
> In an `async` function, `try { return getJSON(url) } catch {}` never catches the rejection, because the promise is returned before it rejects (seen in the test run). Write `return await`: MDN notes it's at least as fast and keeps the function in stack traces.[^7]

> [!warning] Unhandled rejections crash Node
> A rejected promise with no handler is raised as an uncaught exception by default (`--unhandled-rejections=throw`), and the process exits with code 1. Browsers log it and fire `unhandledrejection`.[^8][^2]

## Review exercise

Read the first usable result from several mirrors. A fast failure should leave slower successes in contention.[^lab]

**Which combinator waits for every outcome?** allSettled fulfills with ordered status records, carrying value for success and reason for failure.

Decide whether you need the first settlement, first fulfillment, every fulfillment or a report on every outcome. Use race, any, all or allSettled respectively.[^lab]

### What happens if the fastest replica fails? #level/mid

race adopts that failure. any waits for a fulfillment and rejects with AggregateError only when all inputs reject.[^lab]

```mermaid
flowchart LR
  A["Replicas"] --> B["First success"] --> C["Result"]
```
*Replicas → First success → Result in the example below.*[^lab]

Use `src/settle.mjs` for this isolated job-feed exercise. Run `node src/settle.mjs`.

```js
import assert from "node:assert/strict"
const failed = Promise.reject(new Error("offline"))
const ok = Promise.resolve("jobs")
assert.equal(await Promise.any([failed,ok]),"jobs")
await assert.rejects(Promise.any([]),AggregateError)
assert.deepEqual(await Promise.all([]),[]) // no work required
```

### What can break #level/senior

**Does a winner stop the remaining HTTP work?** Settlement does not cancel the other operations. Give each loser an abort signal if its work can be abandoned.[^lab]

**Compare all, allSettled, any and race on empty input.** all and allSettled fulfill with empty arrays. any rejects and race stays pending indefinitely. Handle the empty set before waiting for a winner.[^lab]

### Try it before reading the answer

Make both mirrors fail in reverse order.

> [!example]- One way to check your solution
> Inspect AggregateError.errors. Its entries follow input order, even if the second fails first.

> [!ai] Verified on 2026-12-15
> The new runnable example passed on Node 26.15.0 with strict JavaScript checking in TypeScript 7.0.2. Browser support comes from documentation.

## Check yourself

> [!question]- A 404 from `fetch`: fulfilled or rejected?
> Fulfilled. Only network failures (and aborts) reject. Check `res.ok`.

> [!question]- You need the job, then its company, then three unrelated logos. How many `await` steps?
> Three: job, then company (it needs `job.companyId`), then one `Promise.all` for the logos.

> [!question]- `Promise.all` vs `Promise.allSettled`?
> `all` fails fast on the first rejection; `allSettled` waits for everything and reports each outcome.

> [!ai] Verified (2026-11-29, Node 24.22.3 and 26.13.1)
> `src/api.js` ran against a local `node:http` test server with 20–30 ms delays. The 94 ms vs 33 ms timings, the combinator outcomes (including `AggregateError` with 2 errors), the `TimeoutError`, `withResolvers`, `Promise.try`, `Array.fromAsync`, the missing-`await` and `forEach` gotchas, the `return` vs `return await` difference and the Node exit code 1 were all observed.
> The `no-floating-promises` lint rule is from my own knowledge, not from these sources.

## Related

[[JavaScript Event Loop]] · [[JavaScript Error Handling]] · [[JavaScript Iterators and Generators]] · TanStack Query *no topic yet* (caching and retrying these calls in React) · Hono *no topic yet* (the real API slice)

[^1]: [[src 2026-11-29 javascript docs]]: MDN, Promise (states, concurrency methods)
[^2]: [[src 2026-11-29 javascript docs]]: MDN, Using promises (chaining, composition, rejection events)
[^3]: [[src 2026-11-29 javascript docs]]: MDN, async function
[^4]: [[src 2026-11-29 javascript docs]]: MDN, Window: fetch()
[^5]: [[src 2026-11-29 javascript docs]]: MDN, AbortSignal.timeout()
[^6]: [[src 2026-11-29 javascript docs]]: ECMA-262 draft, Introduction; MDN, Promise.withResolvers / Promise.try / Array.fromAsync
[^7]: [[src 2026-11-29 javascript docs]]: MDN, await (improving stack trace)
[^8]: [[src 2026-11-29 javascript docs]]: Node docs, cli → `--unhandled-rejections`

[^lab]: [[src 2026-12-15 javascript language and runtimes]] — MDN promises, Promise.any and AggregateError. The job-feed constraints and exercises are teaching examples.

> [!lesson-nav] JavaScript · 8 of 62
> [[JavaScript Event Loop|← Previous]] · [[_JavaScript|Topic map]] · [[JavaScript Iterators and Generators|Next → Iterators and Generators]]
