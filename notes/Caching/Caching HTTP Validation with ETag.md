---
type: concept
status: draft
sources: ["[[src 2026-11-29 caching docs]]"]
created: 2026-11-29
updated: 2026-11-29
verified:
review_after: 2027-05-29
generated_by: "claude-opus-5-5 · high · Claude Code (T3 Code)"
levels: [junior, mid]
aliases: [ETag, If-None-Match, 304 Not Modified, conditional request, revalidation, Last-Modified, If-Modified-Since]
tags: [caching, http, web]
---

# Caching HTTP Validation with ETag

> [!abstract] In one breath
> When a cached response goes stale, the cache doesn't have to download it again. It asks "is my copy still current?" with `If-None-Match: <etag>`, and the server answers `304 Not Modified` with **no body** if it is.
> An **ETag** is a short fingerprint of the response that the server picks and changes whenever the content changes.

## The story

The candidate's browser has job 42's JSON from a minute ago. It's stale now (`max-age=60`), but job 42 hasn't changed.
Without validation the browser downloads the whole thing again. With an ETag it sends one header, gets back a headers-only `304`, and reuses its copy.
That's also how `no-cache` stays cheap: "check every time" costs a round trip, not a download.

## The picture

```mermaid
sequenceDiagram
  participant B as Browser cache
  participant API as apps/api
  B->>API: GET /jobs/42
  API-->>B: 200 + body, ETag "Fby5t_Mz…", max-age=60
  Note over B: 60 s later the copy is stale
  B->>API: GET /jobs/42 with If-None-Match "Fby5t_Mz…"
  API-->>B: 304 Not Modified (headers only)
  Note over B: copy is fresh again for 60 s
  Note over API: employer renames job 42
  B->>API: GET /jobs/42 with If-None-Match "Fby5t_Mz…"
  API-->>B: 200 + new body, ETag "iNzInbMK…"
```
*A match means "keep yours"; a mismatch means "here's the new one".*[^1][^2]

## How it works

### 1. The two validators
| Validator | Response header | Request header that sends it back |
|---|---|---|
| entity tag | `ETag: "33a64df5"` | `If-None-Match: "33a64df5"` |
| modification time | `Last-Modified: <date>` | `If-Modified-Since: <date>` |
[^1]

If a request has both, `If-None-Match` wins.[^3] ETags were standardised because dates are hard to parse, have one-second resolution, and are hard to keep in sync across servers.[^1] RFC 9110 prefers sending both on a `200`.[^1]

### 2. What makes a good ETag
The value is opaque: the server chooses how to make it, for example a hash of the body or a revision number.[^1][^4]
- A **strong** ETag (`"abc"`) changes whenever the body bytes would change.[^4]
- A **weak** ETag (`W/"abc"`) means "semantically the same", and must be marked `W/` if it doesn't meet the strong rules.[^4]
- `If-None-Match` uses the **weak comparison**, so `W/"abc"` matches `"abc"`.[^5]

### 3. The 304 rules
- For `GET`/`HEAD`, a matching `If-None-Match` must get `304`; any other method gets `412 Precondition Failed`.[^5]
- A `304` "cannot contain content"[^6], but it **must** repeat the headers a `200` would have had: `ETag`, `Cache-Control`, `Expires`, `Vary`, `Date`, `Content-Location`.[^6] The cache updates its stored headers from them.[^3]

### 4. In the job board
`apps/api/src/http/server.ts`: one helper for every cacheable JSON route, so no route forgets the ETag
```ts
// Strong ETag: a hash of the exact bytes we send. Same bytes → same tag.
const etagOf = (body: string) => `"${createHash("sha256").update(body).digest("base64url").slice(0, 27)}"`

// If-None-Match may list several tags, or "*". Weak comparison: ignore a W/ prefix.
function matches(ifNoneMatch: string | undefined, etag: string): boolean {
  if (!ifNoneMatch) return false
  if (ifNoneMatch.trim() === "*") return true
  return ifNoneMatch.split(",").some((t) => t.trim().replace(/^W\//, "") === etag)
}

function sendCached(req: IncomingMessage, res: ServerResponse, body: string, cacheControl: string) {
  const etag = etagOf(body)
  res.setHeader("Cache-Control", cacheControl)   // set BEFORE the 304 branch: a 304 must carry it too
  res.setHeader("ETag", etag)
  if (matches(req.headers["if-none-match"], etag)) {
    res.statusCode = 304                         // headers only, no body
    return res.end()
  }
  res.setHeader("Content-Type", "application/json")
  res.end(body)
}
```
Real run:

| Request | Status | Body |
|---|---|---|
| `GET /jobs/42` | 200 | 251 bytes, `ETag: "Fby5t_Mzx_5t1_w829KHXU3-EhV"` |
| same, `If-None-Match: "Fby5t_Mz…"` | 304 | 0 bytes, same `Cache-Control` and `ETag` |
| same, `If-None-Match: W/"Fby5t_Mz…"` | 304 | 0 bytes (weak comparison) |
| after `renameJob(42, …)`, old tag | 200 | 259 bytes, `ETag: "iNzInbMKcrMoTC3Mma6AmtKy_hW"` |

> [!tip] ETag + `no-cache` is the recipe for HTML and APIs
> `no-cache` forces a check on every reuse, and the ETag turns that check into a tiny `304` when nothing changed.[^1]

## Gotchas

> [!warning] A 304 saves bandwidth, not work
> The helper above still loads job 42 and serialises it to compute the hash. Here that's cheap because `getJob` is a Redis hit. To skip the work too, build the ETag from something you already have, like `updated_at` or a revision number.

> [!warning] Hash the bytes you actually send
> If the ETag comes from one representation but the body differs (another language, a different field set), caches can reuse the wrong body. The tag must change whenever the bytes do; that's the strong-validator rule.[^4]

## Check yourself

> [!question]- What does a 304 response contain?
> Headers only: at least `ETag`, `Cache-Control`, `Date` (and `Vary`, `Expires`, `Content-Location` if a 200 would have them). No body.

> [!question]- Client sends `If-None-Match: W/"abc"`, server's tag is `"abc"`. Match?
> Yes. `If-None-Match` uses weak comparison, which ignores the `W/` prefix.

> [!question]- Why does `no-cache` stay cheap with an ETag?
> Each reuse costs a request, but an unchanged resource answers with a headers-only `304` instead of the full body.

> [!ai] Verified (2026-11-29, Node 24.22.3, TypeScript 7.0.2, Valkey 9.2.1, PostgreSQL 19.0)
> `server.ts` passes `tsc --strict`. The table is real output from `fetch()` against the running server, including the weak-tag match and the new ETag after a rename. `Last-Modified`/`If-Modified-Since` were not implemented or tested.

## Related

[[Caching HTTP Cache-Control]] · [[Caching CDNs and Shared Caches]] · [[Caching Patterns]] · [[_Web Platform|Web Platform]] · [[_TanStack Query|TanStack Query]]

[^1]: [[src 2026-11-29 caching docs]]: MDN HTTP caching (Validation, If-Modified-Since, ETag/If-None-Match, Force Revalidation)
[^2]: [[src 2026-11-29 caching docs]]: RFC 9111 §4.3
[^3]: [[src 2026-11-29 caching docs]]: RFC 9111 §4.3.2, §4.3.4
[^4]: [[src 2026-11-29 caching docs]]: RFC 9110 §8.8.1, §8.8.3
[^5]: [[src 2026-11-29 caching docs]]: RFC 9110 §13.1.2
[^6]: [[src 2026-11-29 caching docs]]: RFC 9110 §15.4.5

> [!lesson-nav] Caching · 8 of 11
> [[Caching HTTP Cache-Control|← Previous]] · [[_Caching|Topic map]] · [[Caching CDNs and Shared Caches|Next → CDNs and Shared Caches]]
