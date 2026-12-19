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
aliases: [try catch finally, custom errors, error cause, AggregateError, Error.isError, using declaration, await using, DisposableStack, Symbol.dispose, explicit resource management]
tags: [enriched, javascript, language]
---

# JavaScript Error Handling

> [!abstract] In one breath
> `throw` an `Error` (or a subclass), catch it with `try…catch` where you can actually **do something** about it, and re-throw everything else. Wrap low-level errors with `{ cause }` so the original survives, check errors with `instanceof` or `Error.isError`, and use `using` to run cleanup automatically when a block exits.

## The story

The job detail page calls the API. Sometimes the job was deleted (404), sometimes the database is down (500), sometimes the network drops.
Each case needs a different screen: "Job not found", "Try again later", or "You're offline".
With one generic `catch (e) { showError(e.message) }`, the user sees `HTTP 404 for /jobs/j9`, the log loses the original cause, and the loading spinner sometimes stays on forever.

## The picture

```mermaid
flowchart TD
  F["fetch /jobs/j9"] -->|"404"| H["HttpError(404)"]
  H --> G{"getJob: status 404?"}
  G -->|"yes"| NF["throw JobNotFoundError<br/>{ cause: HttpError }"]
  G -->|"no"| RE["re-throw HttpError"]
  NF --> UI{"showJob: which error?"}
  RE --> UI
  UI -->|"JobNotFoundError"| P404["404 page"]
  UI -->|"HttpError 5xx"| RETRY["'Try again later'"]
  UI -->|"anything else"| UP["re-throw: a real bug"]
```
*Each layer translates the errors it understands into its own vocabulary and passes the rest up. `cause` keeps the chain.*[^1]

## How it works

### 1. `try`, `catch`, `finally`
"The code in the `finally` block will always be executed before control flow exits the entire construct": after success, after a caught error, and after an uncaught one.[^2]
```js
try {
  showSpinner()
  render(await getJob(baseUrl, id))
} catch (err) {
  showFallback(err)          // only if something above threw
} finally {
  hideSpinner()              // always: this is why the spinner never sticks
}
```
`catch {}` without `(err)` is allowed when you don't need the error (optional catch binding, ES2019).[^2]

### 2. Custom error classes
Subclass `Error` so callers can branch with `instanceof`. MDN: this "results in cleaner and more consistent error handling code."[^3]

**In the job feed** (`src/errors.js`: one file of error types, imported by `api.js` and the UI)
```js
export class HttpError extends Error {
  constructor(status, url, options) {
    super(`HTTP ${status} for ${url}`, options)   // pass options through so { cause } works
    this.name = "HttpError"                       // shown in stack traces and logs
    this.status = status
  }
}

export class JobNotFoundError extends Error {
  constructor(id, options) {
    super(`Job ${id} not found`, options)
    this.name = "JobNotFoundError"
    this.id = id
  }
}
```

### 3. Translate with `cause`, re-throw the rest
`cause` is "used when catching and re-throwing an error with a more-specific or useful error message in order to still have access to the original error."[^4]
```js
// src/api.js
export async function getJob(baseUrl, id) {
  try {
    return await getJSON(`${baseUrl}/jobs/${id}`)   // `return await`, or this catch never sees the rejection
  } catch (err) {
    if (err instanceof HttpError && err.status === 404) {
      throw new JobNotFoundError(id, { cause: err })   // more meaningful name, original kept
    }
    throw err                                           // not ours: let it go up
  }
}
```
And the UI decides what the user sees:
```js
async function showJob(id) {
  try {
    const job = await getJob(baseUrl, id)
    return `show ${job.title}`
  } catch (err) {
    if (err instanceof JobNotFoundError) return "404 page"
    if (err instanceof HttpError && err.status >= 500) return "try again later"
    throw err                                           // a TypeError here is a bug: don't hide it
  }
}
```

### 4. Checking "is this an error?"
| Check | Catches | Misses |
|---|---|---|
| `err instanceof HttpError` | your own subclass | errors from another realm (iframe, `vm`) |
| `Error.isError(err)` (ES2026) | any real error, from any realm | fakes built with `Object.create(Error.prototype)` (correctly rejected) |

"When checking for `Error` instance, `Error.isError()` is preferred over `instanceof` because it works across realms."[^5]
Anything can be thrown, including strings, so a generic logger should check before reading `err.stack`.
```js
function toLogEntry(err) {
  return Error.isError(err) ? { name: err.name, message: err.message, cause: err.cause } : { thrown: String(err) }
}
```

### 5. Many errors at once: `AggregateError`
Holds a list in `.errors`. `Promise.any` throws one when every promise rejects; you can also throw your own, e.g. "2 of 5 attachment uploads failed".[^6]

### 6. Automatic cleanup: `using` (stage 4, ES2027)
A `using` declaration ties a resource to the block: when the block exits, by finishing or by throwing, its `[Symbol.dispose]()` method runs. Several run in **reverse order** of declaration.[^7]
```js
class Spinner {
  constructor(name) { this.name = name; show(name) }
  [Symbol.dispose]() { hide(this.name) }       // called automatically at block exit
}

function renderFeed() {
  using spinner = new Spinner("feed")
  using badge = new Spinner("badge")
  throw new Error("render failed")
}
// show feed, show badge, hide badge, hide feed, then the error propagates
```
- `await using` calls an async `[Symbol.asyncDispose]()`, e.g. closing a database connection.
- `DisposableStack` collects ad-hoc cleanups: `stack.defer(() => clearInterval(t))`.
- If cleanup itself throws while an error is already in flight, you get a `SuppressedError` holding both (`.error` is the cleanup error, `.suppressed` the original).[^6]

Support: Chrome 134, Firefox 141, Safari 27.3, Node 24 (as of 2026-11), though the edition that names it is ES2027.[^8]

## Gotchas

> [!warning] `return` in `finally` overrides everything
> `try { return "try" } finally { return "finally" }` returns `"finally"`, and it also swallows a thrown error. Never return from `finally`.

> [!warning] Catching too much hides bugs
> A `catch` that handles every error turns a typo (`TypeError`) into "Job not found". Check the type and re-throw the rest.

> [!warning] Forgetting `super(message, options)`
> If a subclass doesn't pass `options` to `super`, `cause` is silently lost.[^3]

## Review exercise

An importer reports invalid data. Distinguish a user-correctable parse failure from an unexpected programming error.[^lab]

**Why retain cause?** A higher-level error gives operation context. Its cause preserves the lower-level failure for diagnostics.

Catch narrowly. Wrap the syntax failure with the page number, preserve its cause and let unrelated failures escape. Keep response bodies out of user-facing errors.[^lab]

### Can a catch assume an Error instance? #level/mid

JavaScript permits throwing arbitrary values. Narrow before reading message or cause and preserve unexpected values.[^lab]

```mermaid
flowchart LR
  A["Read"] --> B["Translate failure"] --> C["Inspect cause"]
```
*Read → Translate failure → Inspect cause in the example below.*[^lab]

Use `src/causes.mjs` for this isolated job-feed exercise. Run `node src/causes.mjs`.

```js
import assert from "node:assert/strict"
function read(text="") {
  try { return JSON.parse(text) }
  catch (cause) {
    if (!(cause instanceof SyntaxError)) throw cause
    throw new Error("Page 3 has invalid JSON",{cause})
  }
}
assert.throws(()=>read("{"),{message:"Page 3 has invalid JSON"})
```

### What can break #level/senior

**Why avoid returning from finally?** An abrupt completion in finally overrides a pending return or throw. A cleanup return can silently convert failure into success.[^lab]

**How do multiple cleanup failures differ from independent failures?** Explicit resource disposal can chain SuppressedError objects as cleanup failures replace pending errors. AggregateError groups peer failures such as rejected replicas.[^lab]

### Try it before reading the answer

Pass valid JSON with the wrong shape.

> [!example]- One way to check your solution
> Parsing succeeds. Add a separate schema step and assert a different error category.

> [!ai] Verified on 2026-12-15
> The new runnable example passed on Node 26.15.0 with strict JavaScript checking in TypeScript 7.0.2. Browser support comes from documentation.

## Check yourself

> [!question]- Why wrap the 404 `HttpError` in a `JobNotFoundError` instead of letting it through?
> The UI should branch on what happened ("job not found"), not on transport details. `cause` keeps the HTTP error for logs.

> [!question]- Where does `hideSpinner()` go so it always runs?
> In `finally`, or as a `using` resource whose `[Symbol.dispose]()` hides it.

> [!question]- In which order do two `using` resources in one block get disposed?
> Reverse order of declaration: last declared, first disposed.

> [!ai] Verified (2026-11-29, Node 24.22.3 and 26.13.1)
> `src/errors.js` and `getJob` ran against a local test server: the 404 → `JobNotFoundError` with `cause.status === 404`, the three `showJob` outcomes, the missed catch without `return await`, `finally` overriding `return`, `Error.isError` vs `instanceof` on a fake, the `using` disposal order on throw, `await using`, `DisposableStack` order and `SuppressedError` fields were all asserted.

## Related

[[JavaScript Promises and Async Await]] · [[JavaScript Prototypes and Classes]] (`extends`) · Sentry *no topic yet* (reporting these errors) · [[_Zod|Zod]] (`ZodError` for invalid input)

[^1]: [[src 2026-11-29 javascript docs]]: MDN, Error (custom error types, cause)
[^2]: [[src 2026-11-29 javascript docs]]: MDN, try...catch
[^3]: [[src 2026-11-29 javascript docs]]: MDN, Error → Custom error types
[^4]: [[src 2026-11-29 javascript docs]]: MDN, Error: cause
[^5]: [[src 2026-11-29 javascript docs]]: MDN, Error.isError()
[^6]: [[src 2026-11-29 javascript docs]]: MDN, AggregateError (and SuppressedError comparison)
[^7]: [[src 2026-11-29 javascript docs]]: MDN, using
[^8]: [[src 2026-11-29 javascript docs]]: browser-compat-data 8.1.11; tc39 finished-proposals.md (Explicit Resource Management, 2027)

[^lab]: [[src 2026-12-15 javascript language and runtimes]] — MDN Error.cause, AggregateError and finally. The job-feed constraints and exercises are teaching examples.

> [!lesson-nav] JavaScript · 10 of 62
> [[JavaScript Iterators and Generators|← Previous]] · [[_JavaScript|Topic map]] · [[JavaScript Collections and Immutability|Next → Collections and Immutability]]
