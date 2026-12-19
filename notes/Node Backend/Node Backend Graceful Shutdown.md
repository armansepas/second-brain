---
type: howto
status: draft
sources: ["[[src 2026-11-29 node-backend docs]]"]
created: 2026-11-29
updated: 2026-11-29
verified:
review_after: 2027-05-29
generated_by: "claude-opus-5-5 · high · Claude Code (T3 Code)"
levels: [mid, senior]
aliases: [graceful shutdown, SIGTERM, SIGINT, server.close, draining connections, closeAllConnections]
tags: [node, backend, http, operations]
---

# Node Backend Graceful Shutdown

> [!abstract] In one breath
> On `SIGTERM`, stop taking new work, let in-flight requests finish, close your resources, then let the process exit by itself. A timer that force-closes connections makes sure "graceful" never turns into "stuck".

## The story

Every deploy of the job board API replaces the old process with a new one. Without shutdown handling, the old process dies mid-request: a candidate's `POST /applications` gets a connection reset, and they don't know whether the application was saved.
With a graceful shutdown, the old process finishes that request and answers `201` before it exits, while the load balancer already sends new traffic to the new process.

## The picture

```mermaid
stateDiagram-v2
  [*] --> Serving
  Serving --> Draining: SIGTERM / SIGINT
  note right of Draining
    health answers 503
    server.close(): no new connections
    idle keep-alive sockets closed
  end note
  Draining --> Closing: last in-flight request done
  Draining --> Forced: timeout fires
  Forced --> Closing: closeAllConnections(), exitCode = 1
  Closing --> [*]: DB pool closed, event loop empty → exit
```
*Two ways out: the clean one (exit code 0) and the timeout (exit code 1). Neither calls `process.exit()`; the process ends when nothing is left on the event loop.*[^1][^2]

## How it works

### 1. Catch the signal
**Pattern:**
```ts
process.once('SIGTERM', () => shutdown('SIGTERM'))  // sent by Docker, Kubernetes, systemd
process.once('SIGINT', () => shutdown('SIGINT'))    // Ctrl+C in a terminal
```
- Without a listener, `SIGTERM`/`SIGINT` exit with code `128 + signal` (143 for SIGTERM, real run). **Adding a listener removes that default**, so your handler is now responsible for the process ending.[^2]
- `SIGTERM` doesn't exist on Windows (you can listen, it just never comes); `SIGINT` from a terminal works everywhere.[^2]

### 2. Stop accepting, finish what's running
`server.close()` "stops the server from accepting new connections and closes all connections … which are not sending a request or waiting for a response". Its callback fires when the last connection is gone.[^1]
Since Node 19, `close()` already reaps idle keep-alive sockets, so `closeIdleConnections()` isn't needed.[^1]

| Method | Closes | Use it |
|---|---|---|
| `server.close(cb)` | listener + idle sockets; waits for active ones | always, first |
| `server.closeIdleConnections()` | idle sockets only | not needed on Node ≥ 19[^1] |
| `server.closeAllConnections()` | **every** HTTP connection, mid-request too | only on timeout, and only *after* `close()`[^1] |

### 3. Put it together
**In the job board API** (`src/shutdown.ts`, called once from `main.ts`):
```ts
async function shutdown(signal: string) {
  if (started) return                       // a second Ctrl+C mustn't start it twice
  started = true
  state.shuttingDown = true                 // GET /health → 503: the load balancer stops routing here
  log.info('shutdown started', { signal })

  const timer = setTimeout(() => {          // safety net
    log.error('shutdown timed out, closing open connections')
    server.closeAllConnections()            // after close(), as the docs advise
    process.exitCode = 1
  }, timeoutMs)
  timer.unref()                             // the timer alone must not keep the process alive

  await new Promise<void>((resolve, reject) => server.close((err) => (err ? reject(err) : resolve())))
  await onClose?.()                         // DB pool, queues: after requests stop needing them
  clearTimeout(timer)
  log.info('shutdown complete')
  // no process.exit(): stdout gets flushed and Node exits once the loop is empty
}
```
*Why this order:* resources close **after** the server, because in-flight requests still use the DB. *Why no `process.exit()`:* it can cut off pending writes, including the last log lines.[^3]

### 4. What it looks like (real runs)
**Clean drain:** a 1.5 s request in flight, `SIGTERM` after 0.2 s, timeout 3 s.
```text
{"level":"info","msg":"shutdown started","signal":"SIGTERM"}
new request during drain: 000 (refused)
slow done [200]                      ← the in-flight request finished normally
{"msg":"db pool closed"}
{"level":"info","msg":"shutdown complete"}
process exit code: 0
```
**Stuck request:** a request that never answers, timeout 1 s.
```text
{"level":"info","msg":"shutdown started","signal":"SIGTERM"}
{"level":"error","msg":"shutdown timed out, closing open connections"}
 [000]                               ← the hanging client was cut off
{"msg":"db pool closed"}
process exit code: 1
```

### 5. The `/health` flip
The route reads the same `state` object:
```ts
router.get('/health', ({ res }) => {
  sendJson(res, state.shuttingDown ? 503 : 200, { status: state.shuttingDown ? 'shutting-down' : 'ok' })
})
```

> [!ai] Added context, not from a source
> Platforms differ in how they stop a container. Kubernetes, for example, sends `SIGTERM`, waits a grace period (30 s by default) and then sends `SIGKILL`, which can't be caught. Keep `SHUTDOWN_TIMEOUT_MS` below that period. Also start Node directly (`node src/main.ts`) as the container's main process: some wrappers (shells, older `npm start` setups) don't forward signals.

> [!tip] `await using` for short-lived servers
> `http.Server` has `[Symbol.asyncDispose]()`, which calls `close()` and resolves when it's done (v24.2+).[^1] Handy in scripts and tests: `await using server = …` closes it at the end of the block.

## Gotchas

> [!warning] A forgotten timer keeps the process alive
> A pending `setTimeout` counts as work for the event loop. If a path skips `clearTimeout` (say `onClose` throws), the process would sit there until the timeout fires. `timer.unref()` tells Node not to wait for that timer.

> [!warning] Long-lived connections never finish
> WebSockets, server-sent events and streaming downloads keep a request "active", so `close()` waits forever. `closeAllConnections()` doesn't even touch upgraded sockets like WebSocket.[^1] Track and end them yourself in `onClose`.

## Check yourself

> [!question]- Why is calling `process.exit(0)` at the end of `shutdown()` a bad idea?
> It exits immediately, possibly before pending stdout writes (the last log lines) are flushed. Set `process.exitCode` if needed and let the loop drain.

> [!question]- In which order do you close the HTTP server and the DB pool, and why?
> Server first, then the pool. In-flight requests may still need the DB until they finish.

> [!question]- You add `process.on('SIGTERM', …)` but your handler forgets to close the server. What happens on SIGTERM?
> Nothing visible: the listener replaced Node's default exit, and the open server keeps the process alive.

> [!ai] Verified (2026-11-29, Node 26.13.1, TypeScript 7.0.2)
> `src/shutdown.ts` type-checks. Both transcripts are trimmed real output of `demo/shutdown-server.ts` driven by a bash script (curl + `kill -TERM`): a clean drain with exit code 0, and the timeout path with exit code 1. A process without a SIGTERM listener exited with 143. `demo/using.ts` showed `await using` closing a server at the end of its block (`listening: false`). The full API also logged `shutdown started` and `shutdown complete` and exited 0 on SIGTERM.

## Related

[[Node Backend HTTP Server]] · [[Node Backend Process and Config]] · [[Node Backend Error Handling]] · [[Node Backend Structured Logging]] · [[_Drizzle ORM|Drizzle ORM]]

[^1]: [[src 2026-11-29 node-backend docs]]: http (`server.close()`, `closeAllConnections()`, `closeIdleConnections()`, `server[Symbol.asyncDispose]()`)
[^2]: [[src 2026-11-29 node-backend docs]]: process (Signal events)
[^3]: [[src 2026-11-29 node-backend docs]]: process (`process.exit`, `process.exitCode`)

> [!lesson-nav] Node Backend · 9 of 12
> [[Node Backend Structured Logging|← Previous]] · [[_Node Backend|Topic map]] · [[Node Backend Streams|Next → Streams]]
