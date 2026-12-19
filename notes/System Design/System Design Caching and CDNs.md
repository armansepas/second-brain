---
type: concept
status: draft
sources: ["[[src 2026-11-29 system-design docs]]"]
created: 2026-11-29
updated: 2026-11-29
verified:
review_after: 2028-11-29
generated_by: "claude-opus-5-5 · high · Claude Code (T3 Code)"
levels: [mid, senior]
aliases: [Caching layers, Cache-aside, CDN, Thundering herd, Request coalescing, Negative caching]
tags: [system-design, caching, cdn, performance]
---

# System Design Caching and CDNs

> [!abstract] In one breath
> A cache keeps a copy of an answer closer to whoever asks, so most requests never reach the database. You trade **freshness** for speed, and you add a new way to fail: the cache can be cold, down, or stale.

## The story

The job board serves ~1,000 read QPS and ~600 reads per write (from [[System Design Requirements and Estimates]]).
The same "Senior Go Engineer at Acme" page is read thousands of times between edits. Each read runs the same query.
Caching that page in a few layers cuts database load by orders of magnitude. The catch: an employer edits the salary and some candidates still see the old one for a while.

## The picture

```mermaid
flowchart TB
  B["Browser cache<br/>private"] --> CDN["CDN edge<br/>shared, near the user"]
  CDN --> RP["Reverse proxy cache<br/>shared, near the servers"]
  RP --> APP["API server<br/>in-process cache"]
  APP --> EXT["External cache<br/>Redis/Valkey"]
  EXT --> DB[("Postgres<br/>source of truth")]
```
*Each layer answers what it can and passes the rest inward. The closer to the user, the faster the hit, and the harder it is to invalidate.*[^1]

## How it works

### 1. The layers

| Layer | Shared? | Good for in the job board | Invalidate by |
|---|---|---|---|
| Browser | private to one user | JS/CSS bundles, a candidate's own saved jobs | URL change (cache busting) |
| CDN | shared, many locations | logos, bundles, public job pages | TTL, or a purge via the CDN's API |
| Reverse proxy | shared, next to servers | hot API responses | TTL |
| In-process | one server | config, tag lists | TTL; every server has its own copy |
| External (Redis) | all servers | job detail objects, search results | delete the key on write, plus TTL |

MDN splits HTTP caches into **private** (one client, "typically a browser cache") and **shared**. Shared caches include managed ones like "reverse proxies, CDNs, and service workers".[^1]

### 2. CDNs
A **CDN** is "a group of servers spread out over many locations" that serve copies from whichever is closest to the user.[^2] It saves the round trip to your origin, and that cross-ocean round trip is ~150 ms (see [[System Design Requirements and Estimates]]).

**Pattern:** versioned static files cache "forever"; HTML is short-lived or purged.
```http
Cache-Control: max-age=31536000, immutable   # /assets/app.3f9a1c.js, the hash in the name changes on deploy
Cache-Control: no-cache                      # the HTML page: always revalidate with the origin
```
MDN calls the first trick **cache busting**: put a version or hash in the URL so the content at that URL never changes.[^3] Main HTML pages can't be busted that way. A CDN with a purge API lets you cache them anyway and "explicitly purg[e] the relevant cache only when an update occurs".[^3]

> [!warning] You can't take back a long `max-age`
> "There is no way to delete responses on an intermediate server that have been stored with a long `max-age`."[^3] Only give long lifetimes to URLs whose content never changes.

### 3. Cache-aside (a side cache)
With a **side cache**, "the application code directly manipulates the cache before and after calls to the data source".[^4] It's the most common app-level pattern.

```mermaid
sequenceDiagram
  participant API as API server
  participant C as Redis
  participant DB as Postgres
  API->>C: GET job:42
  alt hit
    C-->>API: cached job
  else miss
    C-->>API: nil
    API->>DB: SELECT … WHERE id = 42
    DB-->>API: row
    API->>C: SET job:42 (TTL 60 s)
  end
```
*Read the cache; on a miss, load from the database and fill the cache for the next reader.*[^4]

**In the job board** (`apps/api/src/cache/job-cache.ts`, in-memory here so it runs anywhere; swap the `Map` for Redis in production)
```ts
const hit = cache.get(key)
if (hit && hit.expiresAt > now()) return hit.value        // 1. fresh hit: no DB call
const pending = inFlight.get(key)
if (pending) return pending                               // 2. someone is already loading it: share their result
const p = load(key)                                       // 3. miss: ask the source of truth
  .then((value) => { cache.set(key, { value, expiresAt: now() + ttlMs }); return value })
  .finally(() => inFlight.delete(key))
inFlight.set(key, p)
return p
```
Step 2 is **request coalescing**: "only one pending request is out for uncached resources".[^4] Without it, a cold popular key sends every concurrent reader to the database at once, the **thundering herd**.[^4]

> [!example]- `apps/api/src/cache/job-cache.ts`: cache-aside with TTL and coalescing
> ```ts
> type Entry<V> = { value: V; expiresAt: number }
>
> export function cacheAside<V>(load: (key: string) => Promise<V>, ttlMs: number, now: () => number = Date.now) {
>   const cache = new Map<string, Entry<V>>()
>   const inFlight = new Map<string, Promise<V>>()   // coalescing: one pending load per key
>
>   return async function get(key: string): Promise<V> {
>     const hit = cache.get(key)
>     if (hit && hit.expiresAt > now()) return hit.value
>     const pending = inFlight.get(key)
>     if (pending) return pending
>     const p = load(key)
>       .then((value) => {
>         cache.set(key, { value, expiresAt: now() + ttlMs })
>         return value
>       })
>       .finally(() => inFlight.delete(key))
>     inFlight.set(key, p)
>     return p
>   }
> }
>
> // usage: const getJob = cacheAside((id) => db.jobs.findById(id), 60_000)
> ```

### 4. Choosing TTLs, and staleness on purpose
- The TTL "is chosen based on client requirements, such as how tolerant the client can be to stale data".[^4] Job pages: 60 s fits our freshness SLO.
- **Soft + hard TTL:** refresh after the soft TTL; if the database is down, keep serving the old value until the hard TTL.[^4]
- **Negative caching:** also cache "not found" and errors, with a different TTL, so a missing job doesn't hammer the DB.[^4]
- On an employer's edit: write the DB, then **delete** `job:42`. The next read refills it.

> [!ai] Added context, not from a source
> Delete-on-write rather than update-on-write: two concurrent updaters can write cache values in the wrong order, while a delete just forces a fresh read. The TTL is the safety net for the delete you'll eventually miss.

## Gotchas

> [!warning] The service gets "addicted" to its cache
> AWS describes a service whose cache became "a necessary and critical part of its ability to operate": when the cache emptied, the database couldn't take the full load.[^4] Their advice: "Run load tests with caches disabled".[^4]

> [!warning] Cold starts
> A freshly deployed server starts with an empty in-memory cache.[^4] Deploy gradually, or use an external cache that survives deploys.

> [!warning] Personalized responses in a shared cache
> A candidate's "saved jobs" response must be `Cache-Control: private`, or a CDN can serve it to someone else.[^1]

## Check yourself

> [!question]- Why can JS bundles get `max-age=31536000` but job pages can't?
> Bundles have a content hash in the URL, so new content means a new URL. A job page's URL stays the same while its content changes.

> [!question]- What does request coalescing prevent?
> The thundering herd: many concurrent misses on one key all hitting the database. Only one load runs; the others wait for its result.

> [!question]- Which cache layer must never hold a candidate's personal data?
> Shared layers (CDN, reverse proxy) unless the response is keyed per user. Mark personal responses `private`.

> [!ai] Verified (2026-11-29, Node 24.22.3, TypeScript 7.0.2)
> `cacheAside` passes `tsc --strict`. A `node:test` test ran 100 concurrent `get("job-42")` calls on a cold cache: **1** load. A second read was a hit; after the TTL passed (fake clock), it reloaded once. The Redis swap is described, not tested here.

## Related

[[_Caching|Caching]] (the deep dive: HTTP headers, Redis patterns) · [[System Design Consistency and CAP]] · [[System Design Scaling and Load Balancing]] · [[_Web Platform|Web Platform]] · [[_TanStack Query|TanStack Query]] (client-side cache)

[^1]: [[src 2026-11-29 system-design docs]]: MDN HTTP caching (Types of caches)
[^2]: [[src 2026-11-29 system-design docs]]: MDN glossary, CDN
[^3]: [[src 2026-11-29 system-design docs]]: MDN HTTP caching (Avoiding revalidation, Deleting stored responses, More about managed caches)
[^4]: [[src 2026-11-29 system-design docs]]: AWS Builders' Library, "Caching challenges and strategies"

> [!lesson-nav] System Design · 4 of 13
> [[System Design Scaling and Load Balancing|← Previous]] · [[_System Design|Topic map]] · [[System Design Databases and Sharding|Next → Databases and Sharding]]
