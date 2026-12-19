---
type: concept
status: draft
sources: ["[[src 2026-11-29 node-backend docs]]"]
created: 2026-11-29
updated: 2026-11-29
verified:
review_after: 2027-05-29
generated_by: "claude-opus-5-5 · high · Claude Code (T3 Code)"
levels: [junior, mid]
aliases: [middleware, middleware pattern, onion model, next(), compose, error middleware]
tags: [node, backend, http, middleware, pattern]
---

# Node Backend Middleware

> [!abstract] In one breath
> Middleware is a list of functions that each get the request plus a `next()` to call the rest of the list. Code before `next()` runs on the way **in**, code after it runs on the way **out** (the *onion*). Order decides everything: who sees errors, who can stop the request, and what gets logged.

## The story

Every job board route needs the same chores: give the request an id, log it, turn thrown errors into JSON, parse the JSON body.
Copying those lines into each handler means one forgotten `try/catch` crashes the server.
Middleware pulls the chores out into small functions that wrap every route, in one place, in a fixed order.
Express, Koa and [[_Hono|Hono]] all work this way; this note builds the pattern by hand on `node:http`.

## The picture

```mermaid
sequenceDiagram
  participant N as node:http
  participant R as requestId
  participant L as accessLog
  participant E as errorHandler
  participant B as jsonBody
  participant H as route handler
  N->>R: ctx
  R->>L: next()
  L->>E: next()
  E->>B: next()
  B->>H: next()
  H-->>B: done (or throw)
  B-->>E: return
  Note over E: catch → 4xx/5xx JSON
  E-->>L: return
  Note over L: log status + duration
  L-->>R: return
  R-->>N: done
```
*The request goes down through every layer and comes back up through the same layers in reverse, like the layers of an onion.*[^1][^2]

## How it works

### 1. The shape of a middleware
**Pattern:** a function of a context and `next`.
```ts
type Next = () => Promise<void>
type Middleware = (ctx: Context, next: Next) => void | Promise<void>

const timing: Middleware = async (ctx, next) => {
  const start = performance.now()   // way in
  await next()                      // everything downstream runs here
  console.log(performance.now() - start)  // way out
}
```
A middleware can do three things: work and call `next()`, **answer and not call `next()`** (an early exit), or throw.[^2][^3]

### 2. `compose`: the engine behind `app.use`
`compose([a, b, c])` returns one function. `a` gets a `next` that runs `b`, `b` gets one that runs `c`, and the last `next` does nothing.[^2]

**In the job board API** (`src/http/compose.ts`, ~20 lines; Koa's `koa-compose` and Hono's internals work the same way):
```ts
export function compose(stack: Middleware[]): (ctx: Context) => Promise<void> {
  return function run(ctx) {
    let lastIndex = -1
    function dispatch(i: number): Promise<void> {
      if (i <= lastIndex) return Promise.reject(new Error('next() called twice'))
      lastIndex = i
      const fn = stack[i]
      if (!fn) return Promise.resolve()                  // past the end: a no-op
      try {
        return Promise.resolve(fn(ctx, () => dispatch(i + 1)))  // sync or async, same result
      } catch (err) {
        return Promise.reject(err)                        // a sync throw becomes a rejection
      }
    }
    return dispatch(0)
  }
}
```
Real output of `demo/onion.ts`, three tracing middleware around a handler:
```text
A in
 B in
  C in
    handler
  C out
 B out
A out
```

### 3. Order is the design
"Middleware functions that are loaded first are also executed first."[^3] In the onion, *first* also means *outermost*: it runs first on the way in and **last** on the way out.

**In the job board API** (`src/app.ts`):
```ts
const stack: Middleware[] = [
  requestId,           // 1. first: every later log line needs the id
  accessLog,           // 2. outside errorHandler, so it logs the FINAL status (404, 500)
  errorHandler,        // 3. wraps everything that can throw
  jsonBody,            // 4. inside errorHandler: its 400/415 become JSON errors
  createRoutes(state), // 5. the router: the innermost real work
  () => { throw notFound('Route') },   // 6. nothing matched → 404
]
```

| If you swap… | What breaks |
|---|---|
| `errorHandler` before `accessLog` | the client gets the right 404, but the log line says **200**: the log ran while the error was still in flight |
| `jsonBody` before `errorHandler` | invalid JSON escapes the error handler: the client gets an empty **500** instead of a 400 JSON error |
| an auth check after the router | the route has already answered: the check is useless |
| `/jobs/:id` before `/jobs/export.ndjson` in the router | `:id` swallows `export.ndjson` → 404 |

### 4. Early exit
A middleware that answers and doesn't call `next()` stops the chain. Layers outside it still run their "way out" code.[^2] Real output with `[trace('A'), guard, handler]`:
```text
A in
guard: 401, stop here
A out
```
*(the handler never runs)*

### 5. Error middleware
Two styles, same idea: something that sees errors thrown by everything after it.

| Style | Looks like | Where it goes |
|---|---|---|
| **Onion** (Koa, Hono, ours) | an ordinary middleware with `try { await next() } catch` | **early** in the list (outer layer) |
| **Callback chain** (Express) | a 4-argument function `(err, req, res, next)` | **last**, after all routes[^4] |

**In the job board API** (`src/middleware/error-handler.ts`):
```ts
export const errorHandler: Middleware = async (ctx, next) => {
  try {
    await next()
  } catch (err) {
    if (ctx.res.headersSent) { ctx.res.destroy(err as Error); return }   // too late for JSON
    if (err instanceof HttpError) {
      sendJson(ctx.res, err.status, { error: { code: err.code, message: err.message } })
      return
    }
    log.error('unhandled error', { err })                               // a bug: log it all
    sendJson(ctx.res, 500, { error: { code: 'INTERNAL', message: 'Internal Server Error', requestId: ctx.requestId } })
  }
}
```
Placed *after* the code that throws, it catches nothing. Real output: `compose([catcher, thrower])` printed `caught: boom`, while `compose([thrower, catcher])` printed `escaped: boom`.

Hono goes one step further: it catches errors itself and routes them to `app.onError()`, so `next()` never throws there.[^5]

### 6. Express-style vs onion-style

| | Express (`req, res, next`) | Koa / Hono / ours (`ctx, next`) |
|---|---|---|
| `next()` returns | nothing useful (callback style) | a promise: `await next()` waits for downstream |
| "after the handler" code | needs `res.on('finish')` | just code after `await next()` |
| errors | `next(err)` or a rejected promise (Express 5) → error handler[^3][^4] | `throw`, caught by an outer `try/catch` |
| forgotten `next()` | "the request will be left hanging"[^3] | the chain stops; outer layers still finish |

> [!ai] Added context, not from a source
> The "`res.on('finish')`" row is general Express practice, not from the Express guide: `res` emits `'finish'` when the response has been sent (see the `http` docs), which is when an Express logger knows the final status.

## Gotchas

> [!warning] Calling `next()` twice
> Downstream would run twice (two responses, double side effects). Our `compose` rejects with `next() called twice`, like `koa-compose`. Real output: the handler ran once, then `error: next() called twice`.

> [!warning] Forgetting `await` before `next()`
> `next()` without `await` (or `return`) lets the "way out" code run before downstream finishes, and downstream errors slip past your `try/catch`.

> [!warning] Express: answer *or* call `next()`
> If an Express middleware does neither, "the request will be left hanging."[^3]

## Check yourself

> [!question]- Where must the error middleware sit in an onion stack, and why?
> Before (outside) everything that can throw. It catches errors with `try { await next() }`, so it only sees errors from layers inside it.

> [!question]- The access log should record the status of a 404 thrown by the router. Should `accessLog` go before or after `errorHandler`?
> Before (outside) it. Then the error has already been turned into a 404 response when the log's "way out" code runs.

> [!question]- How does a middleware stop a request from reaching the handler?
> It sends a response and doesn't call `next()`.

> [!ai] Verified (2026-11-29, Node 26.13.1, TypeScript 7.0.2)
> `src/http/compose.ts` type-checks under `tsc --strict`. All outputs above are real runs of `demo/onion.ts`: onion order, early exit, `next()` called twice, and the catcher-order pair. The first two rows of the "If you swap" table are real runs of `demo/swap.ts` (log said 200 while the client got 404; empty 500 instead of 400). The job board stack ran end to end (curl results in [[Node Backend HTTP Server]]), and `test/app.test.ts` checks onion order and early exit with `node:test`. The Express and Hono behaviour is quoted from their guides, not run.

## Related

[[Node Backend HTTP Server]] · [[Node Backend Error Handling]] · [[Node Backend Structured Logging]] · [[_Hono|Hono]] · [[_Auth Concepts|Auth Concepts]] · [[_Next.js|Next.js]]

[^1]: [[src 2026-11-29 node-backend docs]]: Hono middleware guide (Execution order)
[^2]: [[src 2026-11-29 node-backend docs]]: Koa guide and Readme (Writing Middleware, cascading, omitting `next()`)
[^3]: [[src 2026-11-29 node-backend docs]]: Express 5 "Writing middleware" and "Using middleware"
[^4]: [[src 2026-11-29 node-backend docs]]: Express 5 "Error handling"
[^5]: [[src 2026-11-29 node-backend docs]]: Hono middleware guide (note on errors and `app.onError()`)

> [!lesson-nav] Node Backend · 6 of 12
> [[Node Backend HTTP Server|← Previous]] · [[_Node Backend|Topic map]] · [[Node Backend Error Handling|Next → Error Handling]]
