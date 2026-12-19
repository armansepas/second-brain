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
aliases: [structured logging, JSON logs, NDJSON logs, request id, AsyncLocalStorage, access log]
tags: [node, backend, logging, observability]
---

# Node Backend Structured Logging

> [!abstract] In one breath
> Log **one JSON object per line** to stdout, with the same fields every time (`time`, `level`, `msg`, `requestId`, …). Use `AsyncLocalStorage` so every line written during a request carries that request's id without passing it around.

## The story

A candidate reports "my application failed at 14:02". The job board API's logs are free text: `Error: db down` with no hint of which request, user or route caused it, mixed with thousands of other lines.
With structured logs you filter `requestId = "…"` and see every line of that one request, in order: received, validated, DB error, 500.
The candidate's browser even shows the id, because the API returns it in the `x-request-id` header.

## The picture

```mermaid
sequenceDiagram
  participant C as Client
  participant R as requestId middleware
  participant S as AsyncLocalStorage
  participant H as handlers (any depth, any await)
  participant O as stdout
  C->>R: GET /jobs/j9 (x-request-id?)
  R->>S: run({ requestId }, next)
  S->>H: next()
  H->>S: log.error(...) → getStore()
  S-->>H: { requestId }
  H->>O: {"level":"error","requestId":"…","msg":"…"}
  R-->>C: 404 + x-request-id header
```
*The store set at the top of the request is visible in every callback and `await` below it, so no function needs a `requestId` parameter.*[^1]

## How it works

### 1. The log line
**Pattern:** a flat JSON object, one per line (NDJSON), written to stdout.
```json
{"time":"2026-11-29T15:04:55.976Z","level":"info","msg":"request","requestId":"6d05fed1-…","method":"GET","path":"/jobs/j9","status":404,"durationMs":0}
```

| Field | Why |
|---|---|
| `time` (ISO 8601, UTC) | sortable, unambiguous |
| `level` | filter noise: `debug` < `info` < `warn` < `error` < `fatal` |
| `msg` | a short, **constant** event name (`request`, `shutdown started`); variable data goes in fields |
| `requestId` | joins every line of one request |
| event fields | `status`, `durationMs`, `jobId`, `err`… |

> [!ai] Added context, not from a source
> Writing to stdout and letting the platform collect it is the common "logs are an event stream" approach (Twelve-Factor App). The Node docs only describe how stdout behaves, not this convention. Field names like `level`/`msg`/`time` follow what popular loggers (pino) emit; they are a convention, not a standard.

### 2. A request id for every line
**In the job board API** (`src/logger.ts`, the store; `src/middleware/request-id.ts`, sets it):
```ts
import { AsyncLocalStorage } from 'node:async_hooks'
export const requestContext = new AsyncLocalStorage<{ requestId: string }>()
```
```ts
export const requestId: Middleware = (ctx, next) => {
  const incoming = ctx.req.headers['x-request-id']        // a proxy may have set one
  ctx.requestId = typeof incoming === 'string' && incoming.length <= 128 ? incoming : randomUUID()
  ctx.res.setHeader('x-request-id', ctx.requestId)        // the client can quote it in a bug report
  return requestContext.run({ requestId: ctx.requestId }, next)   // everything inside sees the store
}
```
The docs use exactly this idea, `AsyncLocalStorage` for per-request log ids, as their main example, and recommend it over building your own on `async_hooks`.[^1]

### 3. The logger
**In the job board API** (`src/logger.ts`, ~40 lines, zero dependencies):
```ts
function write(level: Level, msg: string, fields: Record<string, unknown> = {}) {
  if (order[level] < order[minLevel]) return
  const line = { time: new Date().toISOString(), level, msg, ...requestContext.getStore(), ...fields }
  const text = JSON.stringify(line, errorReplacer) + '\n'
  if (level === 'fatal') writeSync(1, text)    // about to exit: write synchronously
  else process.stdout.write(text)
}
```
`errorReplacer` copies `name`, `message`, `stack`, `code` and `cause` out of `Error` objects, because `JSON.stringify(new Error('x'))` is `{}`.

### 4. The access log: one line per request
**In the job board API** (`src/middleware/access-log.ts`), placed *outside* the error handler so it sees the final status:
```ts
export const accessLog: Middleware = async (ctx, next) => {
  const start = performance.now()
  try {
    await next()
  } finally {                            // runs on success and on error
    log.info('request', { method: ctx.req.method, path: ctx.url.pathname,
      status: ctx.res.statusCode, durationMs: Math.round(performance.now() - start) })
  }
}
```
Real lines from one curl session: the caller's own id flows through.
```json
{"level":"info","msg":"request","requestId":"req-42","method":"POST","path":"/applications","status":201,"durationMs":0}
{"level":"info","msg":"request","requestId":"fcfc067a-…","method":"POST","path":"/applications","status":422,"durationMs":2}
```

### 5. stdout can block, or lose lines
Whether a write to stdout is sync or async depends on where it goes:[^2]

| stdout is a… | Linux / macOS | Windows |
|---|---|---|
| file | sync | sync |
| terminal (TTY) | sync | async |
| pipe or socket (containers, log shippers) | **async** | sync |

- **Sync** writes block the event loop; a slow pipe or disk then slows every request. The docs warn about this "particularly … when doing production logging".[^2]
- **Async** writes can be lost if you call `process.exit()` right after. That's why `fatal` uses `fs.writeSync`.[^2][^3]

### 6. What not to log
> [!ai] Added context, not from a source
> Never log passwords, tokens, session cookies or full request bodies. Log ids (`jobId`, `userId`) instead of personal data such as an applicant's email. This mirrors Zod's own default of not putting input data in its issues, to avoid logging sensitive values by accident ([[src 2026-11-29 zod docs]]).

## Use a library when…

| Hand-rolled (this note) | A logging library |
|---|---|
| a small service, zero dependencies, you control every field | high volume: async batching off the main thread, redaction rules, transports |

> [!ai] Added context, not from a source
> pino (*no topic yet*, v10.4.0 on npm as of 2026-11-29) is the usual choice for Node APIs and is used by Fastify. It was not tested for this note. For traces and metrics next to logs, see [[_OpenTelemetry|OpenTelemetry]]; for error reporting, [[_Sentry|Sentry]].

## Gotchas

> [!warning] Variable data in `msg`
> ``log.info(`Job ${id} viewed`)`` makes every line unique, so you can't count or group them. Use `log.info('job viewed', { jobId: id })`.

> [!warning] Leaving the store
> Code started *outside* `requestContext.run()` (e.g. a timer created at startup) has no store, so its lines have no `requestId`. That's correct, not a bug.

## Check yourself

> [!question]- How does a log line deep in a route get the request id without a parameter?
> The request-id middleware runs the rest of the chain inside `requestContext.run({ requestId }, next)`. `getStore()` returns that object in every callback and `await` that descends from it.

> [!question]- Your API runs in a container and logs to a pipe. Are the writes sync or async, and what follows?
> Async on Linux. They don't block the loop, but a `process.exit()` right after can drop them, so write fatal lines synchronously.

> [!ai] Verified (2026-11-29, Node 26.13.1, TypeScript 7.0.2)
> The logger and middleware type-check and ran in `apps/api`. The JSON lines above are trimmed copies of real output (times shortened); `x-request-id: req-42` sent by curl appeared in the log and in the response header, and `test/app.test.ts` asserts the header echo. `demo/fatal.ts` threw inside a timer with stdout piped to `cat`: the `fatal` JSON line (with `err.name`, `message`, `stack`) arrived intact and the exit code was 1.

## Related

[[Node Backend Middleware]] · [[Node Backend Error Handling]] · [[Node Backend Process and Config]] · [[_OpenTelemetry|OpenTelemetry]] · [[_Sentry|Sentry]]

[^1]: [[src 2026-11-29 node-backend docs]]: async_context (`AsyncLocalStorage`, logger example)
[^2]: [[src 2026-11-29 node-backend docs]]: process (A note on process I/O)
[^3]: [[src 2026-11-29 node-backend docs]]: process (`process.exit`)

> [!lesson-nav] Node Backend · 8 of 12
> [[Node Backend Error Handling|← Previous]] · [[_Node Backend|Topic map]] · [[Node Backend Graceful Shutdown|Next → Graceful Shutdown]]
