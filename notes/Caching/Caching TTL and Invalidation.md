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
aliases: [TTL, time to live, cache invalidation, cache expiry, EXPIRE, versioned keys, negative caching]
tags: [caching, redis, valkey]
---

# Caching TTL and Invalidation

> [!abstract] In one breath
> A **TTL** is your promise about the worst case: no copy is older than this. **Invalidation** is how you do better than the worst case, by dropping copies when the data changes.
> Use both: invalidate on every write you know about, and keep a TTL as the safety net for the writes you don't.

## The story

An employer fixes a typo in job 42's salary. With only a 5-minute TTL, candidates see the wrong number for up to 5 minutes.
With only invalidation and no TTL, one forgotten code path (a bulk import, a manual SQL fix) leaves a wrong copy **forever**.
And the search pages that list job 42 hold their own copies. Deleting `job:42` doesn't touch them.

## The picture

```mermaid
stateDiagram-v2
  [*] --> Missing
  Missing --> Fresh: miss → load → SET … EX ttl
  Fresh --> Fresh: hit
  Fresh --> Missing: write → DEL (invalidation)
  Fresh --> Missing: TTL ends (expiry)
  Fresh --> Missing: memory full (eviction)
```
*A copy leaves the cache three ways. Only invalidation is tied to the data actually changing.*[^1][^2]

## How it works

### 1. TTL bounds staleness
"The TTL is the upper bound on how long a stale value can be served." A shorter TTL means fewer hits and more DB load; a longer one means more stale reads between writes.[^1] Pick it from the business: how wrong can this be, and for how long?

**In the job board** (`apps/api/src/cache/ttl.ts`: all TTLs in one place, so they're tuned together)
```ts
export const TTL = {
  job: 300,        // 5 min: job text rarely changes, and writes invalidate it anyway
  search: 60,      // 1 min: new jobs should show up in search fast
  notFound: 30,    // shorter than job, so a newly created id becomes visible quickly
} as const
```
The not-found TTL follows Redis's advice: cache "not found" sentinels, but keep them shorter than positive entries.[^1]

### 2. How TTLs behave in Redis and Valkey
| Command | Effect on the TTL |
|---|---|
| `SET k v EX 300` | sets value and a 300 s TTL |
| `SET k v` (again, no option) | **drops** the TTL: "Any previous time to live … is discarded"[^3] |
| `SET k v KEEPTTL` | keeps the existing TTL[^3] |
| `HSET`, `INCR`, `LPUSH` on the key | leave the TTL untouched[^2] |
| `EXPIRE k 30 GT` | only sets it if 30 is longer than the current TTL (since 7.0)[^2] |
| `TTL k` | seconds left; `-1` = no TTL, `-2` = no key |

Expired keys go two ways: *passively* when someone reads them, and *actively* by a background job that samples keys with a TTL.[^2]

### 3. Invalidation strategies
| Strategy | How | Use it for |
|---|---|---|
| **TTL only** | nothing on write | data where a known delay is fine (salary stats) |
| **delete on write** | `DEL` the key after the DB write | one entity: `job:42` |
| **update on write** | write-through, see [[Caching Patterns]] | hot keys read right after writing |
| **versioned keys** | put a version in the key, bump it with `INCR` | a whole family: every search page |
| **tags** | store a tag's "cleared at" time; treat older entries as expired | FusionCache's `RemoveByTagAsync` does this[^4] |
| **events** | the server tells clients a key changed | Redis/Valkey client-side caching, see [[Caching In-Memory LRU vs Redis]] |

### 4. Versioned keys: retire a whole family at once
You can't cheaply find "every search page that contains job 42". So don't. Put a **list version** in every search key and bump it on any job write. Old keys are never read again and expire on their own TTL.

**In the job board** (`apps/api/src/cache/job-cache.ts`)
```ts
export async function renameJob(id: number, title: string) {
  await updateJobTitle(id, title)          // 1. DB first
  await redis.del(jobKey(id))              // 2. drop the one entity
  await redis.incr(jobListVersionKey)      // 3. retire every search page: "…:search:1:…" → "…:search:2:…"
}

export async function searchJobsCached(q: JobSearch) {
  const normal = normalizeSearch(q)
  const version = Number((await redis.get(jobListVersionKey)) ?? 0)   // read the current version first
  const key = jobSearchKey(normal, version)
  // …cache-aside as usual
}
```
Real run: after the rename, the next search missed (one new DB read) and Redis held both `jb:v1:jobs:search:1:6cdc…` and `jb:v1:jobs:search:2:6cdc…`; the old one just waits for its 60 s TTL.

> [!tip] FusionCache's tag trick is the same idea
> `RemoveByTagAsync("product")` doesn't scan or delete. It writes one marker holding a timestamp, and any entry with that tag older than the marker counts as expired the next time it's read.[^4]

### 5. HTTP caches: you mostly can't invalidate
Browsers and proxies clear a URL only when an unsafe request (`POST`, `PUT`, `DELETE`) to that URL passes **through them** with a success status, and that "does not guarantee that all appropriate responses are invalidated globally".[^5]
MDN: "There is no way to delete responses on an intermediate server that have been stored with a long `max-age`."[^6] So for HTTP you choose short lifetimes, change the URL (fingerprinting), or use a CDN that can purge. See [[Caching HTTP Cache-Control]].

## Gotchas

> [!warning] The delete-then-stale-set race
> Reader A misses and reads the **old** row. The writer updates the DB and deletes the key (nothing there yet). Reader A then `SET`s its old row. Real run: the cache said "Backend Engineer", the DB said "Backend Engineer (Node)", stuck for 300 s.
> The TTL caps the damage. That cap is exactly why you never cache without one.

> [!ai] Added context, not from a source
> Common mitigations for that race, from most to least effort: keep TTLs short on data that's written often; delete again a moment after the write ("delayed double delete"); or store a version or `updated_at` with each entry and refuse to overwrite a newer one (Redis 8.4+ and Valkey 8.1+ have `SET … IFEQ`, which makes compare-and-set possible without Lua). None of these were tested here.

> [!ai] Added context, not from a source: don't refresh the TTL on read
> Calling `EXPIRE` on every hit (a "sliding" TTL) means a hot key never expires, so a missed invalidation never heals. Sliding TTLs suit sessions (Redis's own `EXPIRE` "navigation session" pattern refreshes on each page view[^2]), not copies of DB rows.

## Check yourself

> [!question]- Why keep a TTL even when every write invalidates?
> Some writes bypass your code (imports, manual SQL, the race above). The TTL guarantees a wrong copy heals within a known time.

> [!question]- A job changes. How do you clear every cached search page that might list it?
> Don't look for them. Keep a list version in the search keys and `INCR` it; old keys are never read again and expire on their TTL.

> [!question]- You `SET` a key that had a TTL, without `EX`. What's its TTL now?
> None (`TTL` returns `-1`). Plain `SET` discards the old TTL; use `KEEPTTL` or pass `EX` again.

> [!ai] Verified (2026-11-29, Valkey 9.2.1 and Redis 8.12.0, node-redis 6.4.0, PostgreSQL 19.0)
> `redis-cli`/`valkey-cli` on both servers: `SET … EX 300` → `TTL` 300; plain `SET` → `-1`; `SET … KEEPTTL` → 300 kept; `HINCRBY` after `EXPIRE 60` → TTL still 60; `EXPIRE … 30 GT` → `0`, TTL stays 60; missing key → `-2`. The list-version bump and the stale-set race were run with `tsx`; outputs are quoted above.

## Related

[[Caching Patterns]] · [[Caching Keys]] · [[Caching Stampede Protection]] · [[Caching HTTP Cache-Control]]

[^1]: [[src 2026-11-29 caching docs]]: Redis cache-aside node-redis guide (Choose a TTL…, Handle missing records explicitly)
[^2]: [[src 2026-11-29 caching docs]]: Redis `EXPIRE` command (intro, options, How Redis expires keys) and Redis Key eviction
[^3]: [[src 2026-11-29 caching docs]]: Redis and Valkey `SET` command
[^4]: [[src 2026-11-29 caching docs]]: Redis FusionCache page (What FusionCache stores in Redis)
[^5]: [[src 2026-11-29 caching docs]]: RFC 9111 §4.4
[^6]: [[src 2026-11-29 caching docs]]: MDN HTTP caching (Deleting stored responses)

> [!lesson-nav] Caching · 4 of 11
> [[Caching Keys|← Previous]] · [[_Caching|Topic map]] · [[Caching Stampede Protection|Next → Stampede Protection]]
