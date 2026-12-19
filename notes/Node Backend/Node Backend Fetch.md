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
aliases: [fetch in Node, undici, AbortSignal.timeout, AbortSignal.any, HTTP client]
tags: [node, backend, http, fetch]
---

# Node Backend Fetch

> [!abstract] In one breath
> Node has the browser's `fetch()` built in (stable since v21, powered by undici). It **only rejects on network failures**: a 404 or 500 is a normal `Response`, so always check `res.ok`. Always pass a timeout with `AbortSignal.timeout()`.

## The story

The job board imports jobs from partner companies, which publish a JSON feed. The importer calls the feed URL from `apps/api`.
Two things go wrong in production: a partner's server answers `500` and the importer happily parses an HTML error page, and a partner's server hangs and the importer waits forever.
Both are one line each to prevent.

## The picture

```mermaid
flowchart TD
  F["await fetch(url, { signal })"] --> N{"got an HTTP response?"}
  N -->|"no: DNS, refused, reset"| T["rejects: TypeError 'fetch failed'<br/>err.cause.code = ECONNREFUSED…"]
  N -->|"timeout fired"| TO["rejects: TimeoutError"]
  N -->|"caller aborted"| AB["rejects: AbortError"]
  N -->|yes| OK{"res.ok?<br/>(status 200–299)"}
  OK -->|no| E["your code: throw (e.g. 502 to your caller)"]
  OK -->|yes| B["await res.json() / .text() / res.body stream"]
```
*Only the left branches reject. A 500 lands in the `res.ok` check, so that check is yours to write.*

## How it works

### 1. The basics
**Pattern:** same API as the browser.[^1][^2]
```ts
const res = await fetch('https://partner.example/jobs.json', {
  method: 'GET',
  headers: { accept: 'application/json' },
  signal: AbortSignal.timeout(5_000),      // abort after 5 s
})
if (!res.ok) throw new Error(`HTTP ${res.status}`)
const data = await res.json()
```
`Headers`, `Request`, `Response` and `FormData` are globals too.[^1] Node 26.13.1 bundles undici 8.12.4 (`process.versions.undici`).[^1]

### 2. Timeouts and cancellation
- `AbortSignal.timeout(ms)` aborts after `ms` milliseconds.[^1]
- `AbortSignal.any([a, b])` aborts when **either** signal does, e.g. "5 s timeout *or* the server is shutting down".[^1]

**In the job board API** (`src/partners.ts`):
```ts
export async function fetchPartnerJobs(feedUrl: string, signal?: AbortSignal): Promise<PartnerJob[]> {
  const timeout = AbortSignal.timeout(5_000)
  const res = await fetch(feedUrl, {
    headers: { accept: 'application/json' },
    signal: signal ? AbortSignal.any([signal, timeout]) : timeout,   // whichever comes first
  })
  if (!res.ok) {
    // The partner failed, not us: a 502 Bad Gateway for our own caller.
    throw new HttpError(502, 'PARTNER_FEED', `Partner feed answered ${res.status}`)
  }
  const data = (await res.json()) as { jobs: PartnerJob[] }   // validate with Zod in real code
  return data.jobs
}
```

### 3. Real failure modes
Run against a local fake feed on Node 26.13.1:

| Situation | What you get |
|---|---|
| feed answers 200 | `[ { externalId: 'p1', title: 'SRE', company: 'Acme' } ]` |
| feed answers 500 | no rejection from `fetch`; our check throws `HttpError: Partner feed answered 500` |
| feed never answers | `TimeoutError: The operation was aborted due to timeout` (after 5 s) |
| nothing listening on the port | `TypeError: fetch failed`, with `err.cause.code === 'ECONNREFUSED'` |
| caller's signal aborted | `AbortError` |

> [!tip] Look in `err.cause`
> `fetch failed` says nothing useful by itself. The real reason (a system error with a `code`) is in `err.cause`. Log the whole error with its cause ([[Node Backend Structured Logging]]).

### 4. Tuning: dispatchers
Connection pooling, proxies and keep-alive settings live in undici's `Dispatcher`. Pass one per request (`fetch(url, { dispatcher })`) or install `undici` and call `setGlobalDispatcher()`.[^1] You don't need this until profiling says so.

## Gotchas

> [!warning] Unchecked JSON from outside
> `await res.json()` returns `any`-shaped data from someone else's server. Validate it with a schema ([[_Zod|Zod]]) before trusting fields; the `as` cast above only silences TypeScript.

> [!warning] No timeout = a stuck request
> Without a `signal`, a hanging upstream holds your request (and its memory) open. Every outbound call from a server gets a timeout.

> [!warning] Unread bodies
> If you skip reading a response body (e.g. on `!res.ok`), call `await res.body?.cancel()` or read it, so the connection can be reused.

> [!ai] Added context, not from a source
> The "unread bodies" warning and the "validate with Zod" advice are general practice, not from the Node docs. The fetch learn guide also shows undici's lower-level `Pool` and `request()` APIs for heavy traffic; they need `npm i undici` and were not tested here.

## Check yourself

> [!question]- The partner returns `503`. Does `await fetch(...)` throw?
> No. It resolves with `res.status === 503` and `res.ok === false`. You decide what that means.

> [!question]- How do you combine a 5 s timeout with a shutdown signal?
> `signal: AbortSignal.any([shutdownSignal, AbortSignal.timeout(5_000)])`.

> [!question]- `fetch` rejected with `TypeError: fetch failed`. Where is the real reason?
> In `err.cause`, e.g. a system error with `code: 'ECONNREFUSED'`.

> [!ai] Verified (2026-11-29, Node 26.13.1, undici 8.12.4, TypeScript 7.0.2)
> `src/partners.ts` type-checks. Every row of the failure table is real output of `demo/fetch-demo.ts` against a local `node:http` fake feed (the 5 s timeout made the run take 5.2 s). A first attempt used port 1 for "nothing listening" and got `bad port` instead (fetch blocks some ports), so the demo uses port 3999. `test/app.test.ts` covers the 500 → 502 mapping with a mocked `fetch`.

## Related

[[Node Backend HTTP Server]] · [[Node Backend Error Handling]] · [[Node Backend Testing]] · [[_Web Platform|Web Platform]] · [[_TanStack Query|TanStack Query]]

[^1]: [[src 2026-11-29 node-backend docs]]: globals (`fetch`, Custom dispatcher, `AbortSignal.timeout`, `AbortSignal.any`)
[^2]: [[src 2026-11-29 node-backend docs]]: learn "Using the Fetch API with Undici in Node.js"

> [!lesson-nav] Node Backend · 11 of 12
> [[Node Backend Streams|← Previous]] · [[_Node Backend|Topic map]] · [[Node Backend Testing|Next → Testing]]
