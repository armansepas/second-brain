---
type: concept
status: draft
sources: ["[[src 2026-11-29 caching docs]]"]
created: 2026-11-29
updated: 2026-11-29
verified:
review_after: 2027-05-29
generated_by: "claude-opus-5-5 · high · Claude Code (T3 Code)"
levels: [mid, senior]
aliases: [CDN caching, s-maxage, stale-while-revalidate, stale-if-error, request collapse, Vary, reverse proxy cache, managed cache, cache purge]
tags: [caching, http, cdn, web]
---

# Caching CDNs and Shared Caches

> [!abstract] In one breath
> A **shared cache** (CDN, reverse proxy) stores one response and serves it to many users, so it can absorb almost all traffic for a public URL.
> `s-maxage` sets its lifetime separately from the browser's, `stale-while-revalidate` and `stale-if-error` let it answer instantly or survive outages with an old copy, and it **collapses** concurrent misses into one origin request.

## The story

Job 42 is shared on social media and 20 people open it in the same second, from 20 browsers with empty caches. Browser caching can't help: each browser asks once.
A CDN in front of `apps/api` can. It asks the origin once, serves the other 19 from that answer, and keeps serving it for 5 minutes, even during the 10 seconds your API is down for a deploy.

## The picture

```mermaid
stateDiagram-v2
  direction LR
  [*] --> Fresh: stored (age 0)
  Fresh --> StaleWhileRevalidate: age > s-maxage
  StaleWhileRevalidate --> Fresh: background refresh succeeds
  StaleWhileRevalidate --> TrulyStale: window ends with no refresh
  TrulyStale --> Fresh: next request blocks and refetches
  note right of StaleWhileRevalidate
    serve the old copy instantly,
    refresh in the background
  end note
```
*After the fresh lifetime there's a grace window where answers stay instant. Past it, requests wait for the origin again.*[^1]

## How it works

### 1. Kinds of shared cache
- **Proxy caches** run by networks. Under HTTPS they mostly just tunnel and can't cache.[^2]
- **Managed caches** you deploy yourself: reverse proxies, CDNs, service workers. You control them with `Cache-Control` **and** their own config, and you can usually purge them through an API or dashboard.[^2]

That purge is what makes aggressive caching safe: store even the HTML, then purge the relevant URLs when content changes.[^2]

### 2. `s-maxage`: a separate lifetime for shared caches
Shared caches use `s-maxage` over `max-age`; browsers ignore it.[^3] It also implies `proxy-revalidate`: once past it, a shared cache must revalidate before reuse.[^4]
For job 42, `max-age=60, s-maxage=300` means: browsers check back every minute (cheap, it's the CDN answering), the CDN asks your API every 5 minutes.

### 3. `stale-while-revalidate`: answer now, refresh behind the scenes
From RFC 5861: `max-age=600, stale-while-revalidate=30` is fresh for 600 s and "may continue to be served stale for up to an additional 30 seconds while an asynchronous validation is attempted."[^1]
Two rules to remember:[^1]
- **The total is what you must tolerate.** "With both set to 600, the server must be able to tolerate the response being served from cache for up to 20 minutes."
- **It needs traffic.** The refresh only happens when a request arrives inside the window; "If the window is too small, or traffic is too sparse, some requests will fall outside of it, and block."

### 4. `stale-if-error`: survive the origin failing
`stale-if-error=N` lets a cache serve a stale copy for N seconds past freshness when the origin returns `500`, `502`, `503` or `504` (or can't be reached).[^1] RFC 5861's example: `max-age=600, stale-if-error=1200` still answers `200 … Age: 900` while the origin is failing, and passes the error through once age exceeds 1800.[^1]

> [!warning] Browsers mostly ignore these
> MDN: the `stale-if-error` **request** directive "is not supported by any browser".[^3] Treat both stale directives as instructions for CDNs and proxies, and check your CDN's docs for what it honours.

### 5. Request collapse
When identical requests arrive at once, a shared cache forwards **one** to the origin and reuses the answer for all.[^5] This happens even with `max-age=0` or `no-cache`, so a personalised response must be `private` to stay out of it.[^2]
It's the HTTP version of single-flight from [[Caching Stampede Protection]].

### 6. `Vary`: when the URL isn't the whole key
`Vary: Accept-Language` makes a cache store one copy per language.[^2] The RFC says a stored response with `Vary` may only be reused when those request headers match; `Vary: *` never matches.[^6]
- Avoid `Vary: User-Agent`: so many variants that the cache almost never hits.[^2]
- Don't use `Vary: Cookie` to protect personal pages; use `Cache-Control: private`.[^2]

### 7. In the job board, behind a real shared cache
The API's job route sends `max-age=60, s-maxage=300, stale-while-revalidate=60, stale-if-error=86400`. Varnish 9.1 with its default config sat in front of it as a stand-in CDN, and a counter tallied requests reaching the origin.

| Real run through Varnish | Result |
|---|---|
| `GET /jobs/42` twice | 1 origin hit; the second reply had `Age: 1` |
| `GET /me/saved-jobs` (`private, no-cache`) ×3 | 3 origin hits: never shared |
| 20 concurrent requests for cold `/jobs/43` | **1** origin hit (request collapse), all 200 |
| test route `max-age=1, s-maxage=2, stale-while-revalidate=10`, read at 1.5 s | served from cache in 1 ms: `s-maxage` beat `max-age` |
| same route at 2.5 s, after the origin changed `v1` → `v2` | `v1` in 1 ms (stale, refresh started) |
| same route 0.8 s later | `v2`, `Age: 0`, in 1 ms; 2 origin hits in total |

### 8. Security: one cache, many users
- **Personal data in a shared cache** is the classic leak: forget `private` and one user's page is served to others.[^3]
- **Cache poisoning:** an attacker gets a malicious response stored in a shared cache, which then serves it to everyone.[^7] Keep the key tight (see [[Caching Keys]]) and don't let unkeyed request headers change the response.
- A shared cache must not store a response to a request with `Authorization` unless `public`, `s-maxage` or `must-revalidate` allows it.[^4][^3]

> [!ai] Added context, not from a source
> MDN mentions CDN-specific headers such as `Surrogate-Control` and the standard `CDN-Cache-Control` (RFC 9213), which target only the CDN layer.[^2] Neither was fetched or tested here, so check your CDN's docs before relying on them. Next.js and similar frameworks set many of these headers for you; see [[_Next.js|Next.js]].

## Check yourself

> [!question]- `max-age=60, s-maxage=300`: who keeps it how long?
> Browsers 60 s, shared caches (CDN) 300 s. Browsers ignore `s-maxage`.

> [!question]- `max-age=600, stale-while-revalidate=600`: how stale can a user's answer get?
> Up to 20 minutes: 10 fresh plus 10 of stale-while-revalidate.

> [!question]- 20 users hit a cold URL on a CDN at once. How many reach your server, and what should a personal URL do about it?
> Usually one, thanks to request collapse. Personal responses must be `private`, or they can be collapsed and shared.

> [!ai] Verified (2026-11-29, Varnish 9.1.0 in Docker with its built-in VCL, Node 24.22.3, TypeScript 7.0.2, Valkey 9.2.1, PostgreSQL 19.0)
> The table is real output from `fetch()` through Varnish to the API, with an origin-side hit counter. Only Varnish was tested: CDNs differ in which directives they honour, so treat the RFC as the contract and the CDN's docs as the truth for that CDN.

## Related

[[Caching HTTP Cache-Control]] · [[Caching HTTP Validation with ETag]] · [[Caching Stampede Protection]] · [[Caching Keys]] · [[_Web Platform|Web Platform]] · [[_Next.js|Next.js]]

Tools here with no topic yet: Varnish *(no topic yet)*, CDNs in general *(no topic yet)*.

[^1]: [[src 2026-11-29 caching docs]]: RFC 5861 §1, §3, §3.1, §4, §4.1
[^2]: [[src 2026-11-29 caching docs]]: MDN HTTP caching (Proxy caches, Managed caches, Vary, Request collapse, More about managed caches)
[^3]: [[src 2026-11-29 caching docs]]: MDN Cache-Control reference (`s-maxage`, `private`, `public`, request `stale-if-error`)
[^4]: [[src 2026-11-29 caching docs]]: RFC 9111 §3, §5.2.2.10
[^5]: [[src 2026-11-29 caching docs]]: RFC 9111 §4 (collapse requests)
[^6]: [[src 2026-11-29 caching docs]]: RFC 9111 §4.1
[^7]: [[src 2026-11-29 caching docs]]: RFC 9111 §7.1

> [!lesson-nav] Caching · 9 of 11
> [[Caching HTTP Validation with ETag|← Previous]] · [[_Caching|Topic map]] · [[Caching Scenario - Salary Insights Under a Staleness Budget|Next → Scenario - Salary Insights Under a Staleness Budget]]
