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
aliases: [node:http, http.createServer, IncomingMessage, ServerResponse, request lifecycle, writeHead]
tags: [node, backend, http]
---

# Node Backend HTTP Server

> [!abstract] In one breath
> `http.createServer(handler)` calls your handler once per request with two streams: `req` (readable: method, URL, headers, body) and `res` (writable: status, headers, then body, then `end()`). Every framework, Express, Koa or Hono on Node, sits on these two objects.

## The story

The job board API must answer `GET /jobs/j1` with JSON, accept `POST /applications` with a JSON body, and refuse garbage without falling over.
Frameworks hide all of this. When something goes wrong (headers already sent, a body that never arrives, a request that hangs), the error messages talk about `IncomingMessage` and `ServerResponse`.
So build it once by hand.

## The picture

```mermaid
sequenceDiagram
  participant C as Client
  participant S as http.Server
  participant H as your handler
  C->>S: TCP connect, then request line + headers
  Note over S: parser waits up to headersTimeout (default 60 s)
  S->>H: 'request' event (req, res)
  H->>H: read req.method, req.url, req.headers
  C-->>H: body chunks (req is a Readable stream)
  H->>C: res.writeHead(status, headers)
  H->>C: res.write(chunk) … res.end(lastChunk)
  Note over S,C: keep-alive: socket stays open for the next request (keepAliveTimeout, default 5 s)
```
*Headers always go out before the body; once the first byte of body is written, the status and headers are fixed.*[^1][^2]

## How it works

### 1. Create the server
**Pattern:**
```ts
import http from 'node:http'
const server = http.createServer((req, res) => {
  res.end('hello')                 // called once per request
})
server.listen(3000)                // port 0 = pick any free port (handy in tests)
```
The `Server` is an `EventEmitter`; passing the handler is shorthand for `server.on('request', handler)`.[^1]

### 2. Read the request (`req`: an `IncomingMessage`)

| Property | Gives you | Watch out |
|---|---|---|
| `req.method` | `'GET'`, `'POST'`… | |
| `req.url` | path + query only, e.g. `/jobs?remote=true` | no host or protocol: build a `URL` yourself[^1] |
| `req.headers` | object of headers | names are **lower-case**; repeated headers are joined or overwritten (raw list in `req.rawHeaders`)[^1] |
| the body | a **Readable stream** of `Buffer` chunks | must be read; see below |

**In the job board API** (`src/app.ts`, where each request gets its context):
```ts
const ctx: Context = {
  req, res,
  url: new URL(req.url ?? '/', 'http://localhost'),  // base is a dummy; only path + query matter
  requestId: '',
  params: {},
}
const remoteOnly = ctx.url.searchParams.get('remote') === 'true'
```

### 3. Read the body
**Pattern:** collect the stream. `node:stream/consumers` does it in one line.[^1]
```ts
import { text } from 'node:stream/consumers'
const raw = await text(req)          // also: json(req), buffer(req)
```

**In the job board API** (`src/middleware/json-body.ts`): check type and size **before** reading, so a client can't make you buffer a huge body.
```ts
if (!type.startsWith('application/json')) throw new HttpError(415, 'UNSUPPORTED_MEDIA_TYPE', 'Send application/json')
if (Number(ctx.req.headers['content-length'] ?? 0) > 100_000) throw new HttpError(413, 'PAYLOAD_TOO_LARGE', 'Body too large')
const raw = await text(ctx.req)
try { ctx.body = raw === '' ? undefined : JSON.parse(raw) }
catch (cause) { throw new HttpError(400, 'INVALID_JSON', 'Body is not valid JSON', { cause }) }
```

> [!ai] Added context, not from a source
> `content-length` can be missing (chunked uploads) or wrong. A production body reader also counts bytes while reading and stops past the limit. Frameworks' body parsers do this for you.

### 4. Write the response (`res`: a `ServerResponse`)
**Pattern:** status and headers, then body, then `end()`.[^1]
```ts
res.statusCode = 404                              // implicit: sent with the first write
res.setHeader('content-type', 'application/json')
res.end(JSON.stringify({ error: 'not found' }))

res.writeHead(201, { 'content-type': 'application/json' })  // explicit: sent now
res.end(body)
```

**In the job board API** (`src/http/respond.ts`, used by every route):
```ts
export function sendJson(res: ServerResponse, status: number, data: unknown) {
  const body = JSON.stringify(data)
  res.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'content-length': Buffer.byteLength(body),     // bytes, not string length
  })
  res.end(body)
}
```
`res.headersSent` tells you whether it's too late to change the status, which matters for error handling ([[Node Backend Error Handling]]).[^2]

### 5. The timeouts that protect you

| Setting | Default | What it stops |
|---|---|---|
| `server.headersTimeout` | min(`requestTimeout`, 60 000 ms) | clients that send headers very slowly → 408[^2] |
| `server.requestTimeout` | 300 000 ms | a whole request that takes too long → 408[^2] |
| `server.keepAliveTimeout` | 5 000 ms | idle keep-alive sockets held forever[^2] |

The docs say both request timeouts must stay non-zero to protect against Denial-of-Service when there's no reverse proxy in front.[^2]

### 6. Garbage from clients: `'clientError'`
When a client sends malformed HTTP, the server emits `'clientError'`. The default answers `400 Bad Request` (or `431` for huge headers). If you add a listener, it **must** close or destroy the socket.[^2]
```ts
server.on('clientError', (err: NodeJS.ErrnoException, socket) => {
  if (err.code === 'ECONNRESET' || !socket.writable) return void socket.destroy()
  socket.end('HTTP/1.1 400 Bad Request\r\nConnection: close\r\n\r\n')
})
```
Sending `GARBAGE\r\n\r\n` with `nc` got back `HTTP/1.1 400 Bad Request`, and the server kept serving.

## Real implementation

> [!example]- `src/app.ts`: the server, the middleware chain and the safety net
> ```ts
> import http from 'node:http'
> import { compose, type Context, type Middleware } from './http/compose.ts'
> import { notFound } from './errors.ts'
> import { requestId } from './middleware/request-id.ts'
> import { accessLog } from './middleware/access-log.ts'
> import { errorHandler } from './middleware/error-handler.ts'
> import { jsonBody } from './middleware/json-body.ts'
> import { createRoutes } from './routes.ts'
> import { log } from './logger.ts'
>
> export type AppState = { shuttingDown: boolean }
>
> export function createServer(state: AppState = { shuttingDown: false }) {
>   // Order matters: outermost first (see Node Backend Middleware).
>   const stack: Middleware[] = [
>     requestId,
>     accessLog,
>     errorHandler,
>     jsonBody,
>     createRoutes(state),
>     () => { throw notFound('Route') },       // nothing matched
>   ]
>   const run = compose(stack)
>
>   const server = http.createServer((req, res) => {
>     const ctx: Context = {
>       req, res,
>       url: new URL(req.url ?? '/', 'http://localhost'),
>       requestId: '',
>       params: {},
>     }
>     // Never let a rejection escape the request listener: it would crash the process.
>     run(ctx).catch((err) => {
>       log.error('middleware chain failed', { err })
>       if (!res.headersSent) { res.statusCode = 500; res.end() } else res.destroy()
>     })
>   })
>
>   server.on('clientError', (err: NodeJS.ErrnoException, socket) => {
>     if (err.code === 'ECONNRESET' || !socket.writable) return void socket.destroy()
>     socket.end('HTTP/1.1 400 Bad Request\r\nConnection: close\r\n\r\n')
>   })
>
>   return server
> }
> ```

## Gotchas

> [!warning] No response = a hanging client
> If a code path never calls `res.end()`, the client waits until it times out. Every branch must end the response, or hand it to something that does.[^1]

> [!warning] `req` and `res` can emit `'error'`
> They are streams. An `'error'` with no listener is thrown and can crash the process.[^1] Reading through `text()` or `pipeline()` turns it into a rejection you can catch.

> [!warning] `writeHeader` is gone
> `http.Server.prototype.writeHeader()` was removed in Node 26. Use `writeHead()`.[^3]

## Check yourself

> [!question]- A client sends `X-Request-Id: abc`. How do you read it?
> `req.headers['x-request-id']`: Node lower-cases all header names.

> [!question]- Why check `content-length` before `await text(req)`?
> Reading buffers the whole body in memory. Refusing big bodies first stops one client from eating memory (and the event loop with a huge `JSON.parse`).

> [!question]- What does `req.url` contain for `https://api.example.com/jobs?remote=true`?
> `/jobs?remote=true`, only the path and query.

> [!ai] Verified (2026-11-29, Node 26.13.1, TypeScript 7.0.2)
> `apps/api` passes `tsc` and ran with `node --env-file=.env src/main.ts`. curl results: `/health` 200 with an `x-request-id` header, `/jobs/j9` 404 JSON, bad JSON 400, invalid application 422, valid application 201, a form body 415, an unknown route 404, raw garbage over `nc` → `HTTP/1.1 400 Bad Request`. The timeout defaults are quoted from the v26.13.1 `http` docs, not measured.

## Related

[[Node Backend Middleware]] · [[Node Backend Error Handling]] · [[Node Backend Streams]] · [[Node Backend Graceful Shutdown]] · [[_Hono|Hono]] · [[_Web Platform|Web Platform]]

[^1]: [[src 2026-11-29 node-backend docs]]: learn "Anatomy of an HTTP Transaction"
[^2]: [[src 2026-11-29 node-backend docs]]: http (`server.headersTimeout`, `requestTimeout`, `keepAliveTimeout`, `'clientError'`, `response.headersSent`)
[^3]: [[src 2026-11-29 node-backend docs]]: CHANGELOG_V26, 26.0.0 (http: move writeHeader to end-of-life)

> [!lesson-nav] Node Backend · 5 of 12
> [[Node Backend Process and Config|← Previous]] · [[_Node Backend|Topic map]] · [[Node Backend Middleware|Next → Middleware]]
