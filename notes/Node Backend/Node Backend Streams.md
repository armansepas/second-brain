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
aliases: [Node streams, backpressure, stream.pipeline, highWaterMark, NDJSON export, Readable.from]
tags: [node, backend, streams]
---

# Node Backend Streams

> [!abstract] In one breath
> A stream moves data in chunks instead of all at once, so memory stays flat whatever the size. Connect streams with `pipeline()` from `node:stream/promises`: it handles **backpressure** (a slow reader slows the writer) and destroys every stage if one fails.

## The story

A partner wants **every open job** from the job board as a file. `JSON.stringify(allJobs)` on 200 000 jobs builds one huge string, blocks the event loop while doing it, and holds it all in memory until a slow client has downloaded it.
Streaming writes one job per line as the client reads, so the server never holds more than a small buffer.

## The picture

```mermaid
flowchart LR
  G["async generator<br/>yields one job per line"] -->|"Readable.from()"| R["Readable"]
  R -->|"pipeline()"| W["res (Writable)<br/>socket to the client"]
  W -. "buffer ≥ highWaterMark:<br/>write() returns false → source pauses" .-> R
  W -. "'drain' → source resumes" .-> R
```
*Data flows right; the "slow down" signal flows back left. `pipeline()` wires up both directions and the error handling.*[^1][^2]

## How it works

### 1. Four kinds of stream

| Type | You… | Examples |
|---|---|---|
| `Readable` | read from it | `req` (request body), `fs.createReadStream`, `Readable.from(iterable)` |
| `Writable` | write to it | `res`, `fs.createWriteStream`, `process.stdout` |
| `Duplex` | both, independently | a TCP socket |
| `Transform` | write in, read changed data out | `zlib.createGzip()`, a parser |
[^1]

All streams are `EventEmitter`s, so an unhandled `'error'` event crashes the process ([[Node Backend Error Handling]]).[^1]

### 2. Backpressure and `highWaterMark`
Each stream has a buffer. `writable.write(chunk)` returns `false` once the buffer reaches `highWaterMark`; a well-behaved producer then waits for `'drain'`.[^1]
The default is **64 KiB** for byte streams on Linux/macOS (16 KiB on Windows) and **16 objects** in object mode. It's "a threshold, not a limit".[^1]

Real output (a `Writable` with `highWaterMark: 4`, writing `'abc'` three times):
```text
write() returned: [ true, false, false ]
drain: safe to write again
```
You rarely write this loop yourself: `pipeline()` respects the `false` for you.

### 3. `pipeline()`: the one to use
**Pattern:**
```ts
import { pipeline } from 'node:stream/promises'
await pipeline(source, transform1, transform2, destination)   // rejects once, on the first error
await pipeline(source, dest, { signal })                       // AbortSignal cancels everything
```
Async generator functions work as stages too.[^1]

**Why not `.pipe()`:** if the source errors, `.pipe()` does **not** close the destination, so you leak streams unless you clean up by hand. `pipeline()` calls `destroy(err)` on every stage that hasn't already finished.[^1][^2]

Real output: a 3-stage pipeline whose `Transform` gets a line of invalid JSON:
```text
stored j1
pipeline failed: SyntaxError | destroyed: true true true
```

### 4. In the job board: the NDJSON export
**In the job board API** (`src/routes.ts`): `GET /jobs/export.ndjson` streams one JSON object per line (NDJSON, the same format as the logs).
```ts
// Registered before /jobs/:id, or ":id" would swallow "export.ndjson".
router.get('/jobs/export.ndjson', async ({ res }) => {
  res.writeHead(200, { 'content-type': 'application/x-ndjson' })
  async function* lines() {
    for (const job of jobs) if (job.status === 'open') yield JSON.stringify(job) + '\n'
  }
  await pipeline(Readable.from(lines()), res)   // pauses the generator when the client is slow
})
```
*Why a generator:* it produces lines only as fast as `res` accepts them. With a real DB (the [[_Drizzle ORM|Drizzle ORM]] slice), the generator would read rows in pages or through a cursor instead of loading them all.
*Why no `content-length`:* the size isn't known up front, so Node sends the body chunked.

> [!ai] Added context, not from a source
> If the client disconnects mid-download, `pipeline` rejects (the socket was destroyed) and the error handler sees `headersSent === true`, so it destroys the response instead of trying to send JSON. That's the "too late for a status code" path in [[Node Backend Error Handling]].

### 5. Reading streams
- Whole body, small: `await text(req)` / `json(req)` from `node:stream/consumers` ([[Node Backend HTTP Server]]).
- Chunk by chunk: `for await (const chunk of req) { … }`. Readable streams are async iterables.[^1]

## Gotchas

> [!warning] Writing after `pipeline` took over
> Once `pipeline(..., res)` fails, `res` is destroyed. The docs show that a later `res.end('error!!!')` can't be sent.[^1] Let the error middleware decide what to do.

> [!warning] `process.stdout` never closes
> `pipe()`/`pipeline()` into `process.stdout` or `process.stderr` never ends them; they stay open until the process exits.[^1]

> [!warning] Object mode counts objects, not bytes
> In object mode `highWaterMark` is a number of objects (default 16). A stream of 16 huge objects can still use a lot of memory.[^1]

## Check yourself

> [!question]- What does `false` from `writable.write()` mean, and what should the producer do?
> The buffer is at or over `highWaterMark`. Stop writing and wait for `'drain'`, or let `pipeline()` handle it.

> [!question]- Why prefer `pipeline()` over `a.pipe(b).pipe(c)`?
> `pipeline()` forwards errors, destroys every stage on failure, and gives one promise to `await`. `.pipe()` leaves the destination open if the source fails.

> [!question]- Why must `/jobs/export.ndjson` be registered before `/jobs/:id` in this router?
> The router takes the first match, and `/jobs/:id` matches any second segment, including `export.ndjson`.

> [!ai] Verified (2026-11-29, Node 26.13.1, TypeScript 7.0.2)
> `demo/streams-demo.ts` printed the default high-water marks (`65536` bytes, `16` objects on Linux), the `[true, false, false]` / `drain` output and the destroyed-pipeline line shown above. `curl /jobs/export.ndjson` against `apps/api` returned one job per line. The client-disconnect callout was not tested.

## Related

[[Node Backend HTTP Server]] · [[Node Backend Event Loop]] · [[Node Backend Fetch]] · [[Node Backend Structured Logging]] · [[_Web Platform|Web Platform]]

[^1]: [[src 2026-11-29 node-backend docs]]: stream (Types of streams, Buffering, `stream.pipeline`, `getDefaultHighWaterMark`, `readable.pipe` caveat)
[^2]: [[src 2026-11-29 node-backend docs]]: learn "Backpressuring in Streams"

> [!lesson-nav] Node Backend · 10 of 12
> [[Node Backend Graceful Shutdown|← Previous]] · [[_Node Backend|Topic map]] · [[Node Backend Fetch|Next → Fetch]]
