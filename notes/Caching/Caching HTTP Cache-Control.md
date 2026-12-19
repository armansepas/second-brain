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
aliases: [Cache-Control, max-age, no-cache, no-store, private, public, immutable, HTTP caching, freshness, cache busting]
tags: [caching, http, web]
---

# Caching HTTP Cache-Control

> [!abstract] In one breath
> `Cache-Control` is a response header that tells every HTTP cache on the way (the browser, proxies, CDNs) **whether** it may store a response, **for how long** it stays fresh, and **who** may reuse it.
> Most sites need only four recipes: fingerprinted assets cached for a year, HTML and APIs with `no-cache`, `private` for anything personal, and `no-store` for secrets.

## The story

Job 42 is still viral. Redis made the API fast, but every page view still travels to your server.
The browser could keep the job JSON for a minute and the CDN for five, so most requests never reach you. But the candidate's "saved jobs" list must never land in a shared cache, and their API token must never be stored anywhere.
One header controls all of this, and its words don't mean what they sound like.

## The picture

```mermaid
flowchart TD
  S{"What is this response?"}
  S -->|"secret: tokens, payment"| NS["no-store<br/>never stored anywhere"]
  S -->|"personal: saved jobs"| PR["private, no-cache<br/>only this browser, check every time"]
  S -->|"public, changes: HTML, job JSON"| NC["no-cache + ETag<br/>or a short max-age"]
  S -->|"never changes: app.3f9a1c.js"| IM["public, max-age=31536000, immutable"]
```
*Pick the recipe by who may see it and whether the URL changes when the content does.*[^1]

## How it works

### 1. Private vs shared caches
A **private** cache belongs to one user (the browser). A **shared** cache sits between clients and the server and reuses one response for many users: proxies, CDNs, reverse proxies.[^1][^2]
That split is the whole reason `private` and `s-maxage` exist.

### 2. Fresh vs stale
A stored response is **fresh** while its **age** (seconds since the origin generated it) is under its **freshness lifetime**: `response_is_fresh = (freshness_lifetime > current_age)`.[^2]
A shared cache that kept a response for a day sends `Age: 86400`, and the browser subtracts that from `max-age`.[^1]

The lifetime is the first of these that's present:[^2]
1. `s-maxage` (shared caches only)
2. `max-age`
3. `Expires` minus `Date` (old HTTP/1.0 style; `max-age` wins if both exist[^1])
4. a **heuristic**: if there's none of the above, caches may guess, typically 10% of the time since `Last-Modified`.[^2]

> [!warning] No header does not mean "don't cache"
> Thanks to heuristic caching, a response with no `Cache-Control` can still be stored and reused. MDN: "basically all responses should explicitly specify a `Cache-Control` header."[^1]

### 3. The directives that matter
| Directive | Means | Common mistake |
|---|---|---|
| `max-age=N` | fresh for N seconds after it was **generated** | thinking it counts from when *you* received it[^3] |
| `s-maxage=N` | like `max-age`, for shared caches only; overrides `max-age` there | — |
| `no-cache` | may be stored, but **must be revalidated** before every reuse | thinking it means "don't cache"[^3] |
| `no-store` | must not be stored at all | using it everywhere: you lose the back/forward cache[^1] |
| `private` | only a private (browser) cache may store it | forgetting it on logged-in pages[^3] |
| `public` | a shared cache may store it even if the request had `Authorization` | adding it everywhere: not needed otherwise[^1] |
| `must-revalidate` | once stale, revalidate or fail with `504`; never serve it stale | — |
| `immutable` | won't change while fresh: skip revalidation on reload | using it on URLs whose content can change |
| `stale-while-revalidate=N`, `stale-if-error=N` | may serve stale for N more seconds while refreshing / on errors | see [[Caching CDNs and Shared Caches]] |
[^3][^2]

If directives conflict, "the most restrictive directive should be honored."[^2] So `private, no-cache, no-store, max-age=0, must-revalidate` is just `no-store` with extra words.[^3]

### 4. The four recipes
**Fingerprinted assets: cache busting.** Put a version or hash in the URL (`app.3f9a1c.js`). A new build means a new URL, so the old one can be cached "forever".[^1]
```http
Cache-Control: public, max-age=31536000, immutable
```

**HTML and URLs you can't rename.** Store it, but check with the server each time. Pair it with an `ETag` so the check is a tiny `304` (see [[Caching HTTP Validation with ETag]]).[^1]
```http
Cache-Control: no-cache
```

**Personal responses.** Never in a shared cache.[^1]
```http
Cache-Control: private, no-cache
```

**Secrets.**
```http
Cache-Control: no-store
```

### 5. In the job board
`apps/api/src/http/server.ts` (plain `node:http` here so the headers stay visible; the real app's API is Hono, see [[_Hono|Hono]])
```ts
// Public job detail: browser 60 s, CDN 5 min, CDN may serve it stale briefly (see the CDN note)
sendCached(req, res, JSON.stringify(job), "max-age=60, s-maxage=300, stale-while-revalidate=60, stale-if-error=86400")

// Saved jobs: personal. Only this browser, and it must check back every time.
sendCached(req, res, JSON.stringify([42, 44]), "private, no-cache")   // stub ids: the saved-jobs slice owns the real query

// Fingerprinted bundle: the URL changes when the content does.
res.setHeader("Cache-Control", "public, max-age=31536000, immutable")

// API token: never stored.
res.setHeader("Cache-Control", "no-store")
```
Real responses from that server:

| Route | Status | `Cache-Control` | `ETag` |
|---|---|---|---|
| `/jobs/42` | 200 | `max-age=60, s-maxage=300, stale-while-revalidate=60, stale-if-error=86400` | `"Fby5t_Mz…"` |
| `/me/saved-jobs` | 200 | `private, no-cache` | `"kPPr7RNy…"` |
| `/assets/app.3f9a1c.js` | 200 | `public, max-age=31536000, immutable` | — |
| `/me/api-token` | 200 | `no-store` | — |

> [!tip] Why `public` isn't on the job route
> MDN: `public` is only needed when the request carries an `Authorization` header; a response with `max-age` is already storable in a shared cache.[^1] `s-maxage` also unlocks the `Authorization` case on its own.[^2]

## Gotchas

> [!warning] A cookie doesn't make a response private
> RFC 9111: "the Set-Cookie response header field … does not inhibit caching."[^2] If the page is personal, say `private` explicitly.

> [!warning] You can't take it back
> Once a shared cache holds a response with a long `max-age`, "there is no way to delete" it from your side, and `no-store` on later responses doesn't delete already-stored copies.[^1] Only use long lifetimes on fingerprinted URLs.

> [!warning] The Back button ignores `no-cache`
> History navigations (the back/forward cache) can show a stored page without revalidating, even with `no-cache` or `must-revalidate`. The spec allows it.[^3]

## Check yourself

> [!question]- `no-cache` vs `no-store`?
> `no-cache` stores it but revalidates before every reuse (cheap with an ETag). `no-store` never stores it at all.

> [!question]- Why can `app.3f9a1c.js` be cached for a year but `index.html` can't?
> The asset's URL changes whenever its content changes, so an old copy is never wrong. The HTML's URL stays the same, so it needs `no-cache` to pick up new builds.

> [!question]- A response has no `Cache-Control` at all. Can a browser reuse it?
> Yes, through heuristic caching (e.g. 10% of the time since `Last-Modified`). Always send an explicit header.

> [!ai] Verified (2026-11-29, Node 24.22.3, TypeScript 7.0.2, Valkey 9.2.1)
> `server.ts` passes `tsc --strict`. The table holds real headers from `fetch()` calls against the running server. Browser-side behaviour (heuristics, back/forward cache) is from the RFC and MDN, not tested here.

## Related

[[Caching HTTP Validation with ETag]] · [[Caching CDNs and Shared Caches]] · [[Caching Keys]] · [[_Web Platform|Web Platform]] · [[_Next.js|Next.js]] · [[_Hono|Hono]]

[^1]: [[src 2026-11-29 caching docs]]: MDN HTTP caching (Types of caches, Heuristic caching, Fresh and stale, Expires or max-age, Don't cache, Deleting stored responses, Common caching patterns)
[^2]: [[src 2026-11-29 caching docs]]: RFC 9111 §1, §3, §4.2, §4.2.1, §4.2.2, §5.2.2.9, §5.2.2.10, §7.3
[^3]: [[src 2026-11-29 caching docs]]: MDN Cache-Control reference (Response directives, Use cases)

> [!lesson-nav] Caching · 7 of 11
> [[Caching In-Memory LRU vs Redis|← Previous]] · [[_Caching|Topic map]] · [[Caching HTTP Validation with ETag|Next → HTTP Validation with ETag]]
