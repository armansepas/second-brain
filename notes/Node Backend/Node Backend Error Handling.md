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
aliases: [Node errors, unhandledRejection, uncaughtException, error.cause, error.code, HttpError]
tags: [node, backend, errors]
---

# Node Backend Error Handling

> [!abstract] In one breath
> In Node, an error nobody catches **kills the whole process**, including every other request in flight. Catch errors per request (an error middleware), branch on `error.code` not `error.message`, wrap with `{ cause }`, and treat `uncaughtException` as "log, then die".

## The story

The first version of the job board API used `http.createServer(async (req, res) => { … })`. One request hit a database error, the `async` handler threw, and **the process exited with code 1**. Every other candidate browsing jobs at that moment got a connection error.
Node's `'request'` event doesn't await your handler, so nothing caught the rejected promise.
This note builds the safety nets in the right order.

## The picture

```mermaid
flowchart TD
  T["error thrown in a route"] --> EH{"inside errorHandler's<br/>try { await next() }?"}
  EH -->|"yes, HttpError"| R4["4xx JSON to the client"]
  EH -->|"yes, anything else"| R5["log + 500 JSON"]
  EH -->|no| L{"caught by run(ctx).catch<br/>in the request listener?"}
  L -->|yes| R0["log + bare 500"]
  L -->|"no (async listener)"| UR["unhandled rejection"]
  UR --> UE["raised as uncaughtException<br/>(default --unhandled-rejections=throw)"]
  EE["EventEmitter 'error'<br/>with no listener"] --> UE
  UE --> X["log synchronously, exit 1<br/>process manager restarts"]
```
*Each layer is a fallback for the one above it. Only the top layer gives the client a useful answer; the bottom one exists so a bug never leaves a half-broken process running.*[^1][^2][^3]

## How it works

### 1. How errors travel in Node

| API style | Error arrives as | You handle it with |
|---|---|---|
| sync (`JSON.parse`, `readFileSync`) | `throw` | `try/catch`[^1] |
| promise (`fs/promises`, `fetch`, `async` fns) | rejection | `await` inside `try/catch`, or `.catch()`[^1] |
| callback (`fs.readFile(path, cb)`) | first argument `err` | `if (err) …`[^1] |
| EventEmitter (streams, sockets, `req`, `res`) | `'error'` event | `.on('error', …)`, or `pipeline()`[^1][^4] |

"Any use of the JavaScript `throw` mechanism will raise an exception that _must_ be handled or the Node.js process will exit immediately."[^1]

### 2. Never let a request's error escape
**Pattern:** the request listener itself must not return a rejected promise.
```ts
http.createServer(async (req, res) => { throw new Error('db down') })   // ❌ crashes the process
http.createServer((req, res) => { run(ctx).catch(fallback) })          // ✅ caught per request
```
Real result of the ❌ line on Node 26.13.1: the stack trace `Error: db down … at Server.emit (node:events…)`, and the process **exited with code 1**. The docs warn that `async` functions as event handlers lead to unhandled rejections.[^4]

**In the job board API** there are two nets, both in `src/`:
1. `middleware/error-handler.ts` is the *main* net: it turns errors into JSON responses (code in [[Node Backend Middleware]]).
2. `app.ts` wraps the whole chain: `run(ctx).catch(...)` logs and sends a bare 500 if even the error handler fails.

### 3. Expected errors vs bugs
**In the job board API** (`src/errors.ts`): expected failures carry their HTTP status.
```ts
export class HttpError extends Error {
  status: number
  code: string
  constructor(status: number, code: string, message: string, options?: ErrorOptions) {
    super(message, options)
    this.name = 'HttpError'
    this.status = status
    this.code = code      // stable, machine-readable: 'NOT_FOUND', 'VALIDATION'…
  }
}
export const notFound = (what: string) => new HttpError(404, 'NOT_FOUND', `${what} not found`)
```
A route just throws: ``if (!job) throw notFound(`Job ${params.id}`)`` gives `404 {"error":{"code":"NOT_FOUND","message":"Job j9 not found"}}`.
Anything that is *not* an `HttpError` is a bug: log the full error, answer a generic 500 with the request id, and never leak the stack to the client.

> [!ai] Added context, not from a source
> This split is often called *operational errors* (expected: bad input, a timeout, a missing row) vs *programmer errors* (bugs: `undefined is not a function`). Handle the first, report and fix the second.

### 4. Branch on `code`, keep the `cause`
- `error.message` from Node "may be changed in any versions"; `error.code` only changes between majors. Branch on the code.[^1]
- System errors carry `code` (`ENOENT`, `ECONNREFUSED`, `EADDRINUSE`, `ECONNRESET`…) plus `syscall`, `path`, `port`.[^1]
- `new Error(msg, { cause })` wraps a low-level error without losing it. `util.inspect` (and so `console.log`) prints the cause chain.[^1]

```ts
try {
  await readFile('/nope/jobs.json')
} catch (err) {
  const e = err as NodeJS.ErrnoException
  if (e.code === 'ENOENT') { /* seed file missing: use an empty list */ }   // real: code 'ENOENT', syscall 'open'
  throw new Error('Could not load jobs seed', { cause: err })               // the original stays in .cause
}
```

### 5. The process-level nets

| Event | When | Default | What you do |
|---|---|---|---|
| `'unhandledRejection'` | a promise rejected and nothing handled it within a turn | raised as an uncaught exception (`--unhandled-rejections=throw`)[^2][^5] | keep the default; fix the missing `await` |
| `'uncaughtException'` | an exception reached the event loop | print the stack, exit code 1[^2] | log **synchronously**, then exit |

"It is not safe to resume normal operation after `'uncaughtException'`."[^2] The process may be in an undefined state, so the right use is synchronous cleanup and exit. An external monitor (a container platform, systemd) restarts it.[^2]

**In the job board API** (`src/main.ts`):
```ts
process.on('uncaughtException', (err, origin) => {
  log.fatal('uncaught exception, exiting', { err, origin })   // fatal = fs.writeSync, survives exit
  process.exit(1)
})
```
*Why `writeSync`:* `process.exit()` doesn't wait for async writes to a pipe, so a normal log line could be lost ([[Node Backend Structured Logging]]).[^2]

## Gotchas

> [!warning] `JSON.stringify(error)` is `{}`
> `message` and `stack` are not enumerable own properties, so they vanish in JSON logs. The job board logger has a replacer that copies `name`, `message`, `stack`, `code` and `cause`. Real output: `JSON.stringify(new Error('x'))` → `{}`.

> [!warning] Too late for a status code
> If headers were already sent (e.g. mid-stream), you can't send a 500. Destroy the response instead; Express's default handler does the same.[^6]

> [!warning] An `'error'` event with no listener crashes
> `ee.emit('error', new Error('whoops'))` with no listener threw and exited with code 1 (real run). Every stream and socket you create needs an error path: a listener, or `pipeline()`.[^4]

> [!warning] `--unhandled-rejections=warn` hides bugs
> With `warn`, the same unhandled rejection only printed `UnhandledPromiseRejectionWarning` and the process carried on (real run). Keep the default `throw`.[^5]

## Check yourself

> [!question]- Why does `http.createServer(async (req, res) => { throw … })` crash the whole server?
> The `'request'` event ignores the returned promise, so the rejection is unhandled, and by default an unhandled rejection is raised as an uncaught exception, which exits the process.

> [!question]- Your code checks `err.message.includes('no such file')`. What's wrong?
> Node's messages can change in any release. Check `err.code === 'ENOENT'`.

> [!question]- Is it OK to log in `'uncaughtException'` and keep serving?
> No. The process state is undefined. Log synchronously, exit non-zero, and let the process manager restart it.

> [!ai] Verified (2026-11-29, Node 26.13.1, TypeScript 7.0.2)
> Real runs in the scratch project: `demo/async-throw.ts` crashed with exit code 1; `demo/unhandled.ts` exited 1 by default and kept running with `--unhandled-rejections=warn`; `demo/ee-error.ts` exited 1; `demo/cause.ts` printed `ENOENT open`, kept `.cause.code`, and showed `JSON.stringify(new Error('x'))` → `{}`. The 404, 400, 415 and 422 JSON errors come from curl against `apps/api`.

## Related

[[Node Backend Middleware]] · [[Node Backend HTTP Server]] · [[Node Backend Structured Logging]] · [[Node Backend Graceful Shutdown]] · [[_Sentry|Sentry]] · [[_Zod|Zod]]

[^1]: [[src 2026-11-29 node-backend docs]]: errors (intro, Error propagation and interception, `error.cause`, `error.code`, Common system errors)
[^2]: [[src 2026-11-29 node-backend docs]]: process (`'uncaughtException'`, `'unhandledRejection'`, `process.exit`)
[^3]: [[src 2026-11-29 node-backend docs]]: events (Error events)
[^4]: [[src 2026-11-29 node-backend docs]]: events (Error events, Capture rejections of promises)
[^5]: [[src 2026-11-29 node-backend docs]]: cli (`--unhandled-rejections=mode`)
[^6]: [[src 2026-11-29 node-backend docs]]: Express 5 "Error handling" (default error handler, `res.headersSent`)

> [!lesson-nav] Node Backend · 7 of 12
> [[Node Backend Middleware|← Previous]] · [[_Node Backend|Topic map]] · [[Node Backend Structured Logging|Next → Structured Logging]]
