---
type: capstone
status: draft
sources: ["[[src 2026-11-29 caching docs]]", "[[src 2026-11-29 caching capstone docs]]"]
topics: ["[[_Caching|Caching]]"]
uses: ["[[_Hono|Hono]]", "[[_PostgreSQL|PostgreSQL]]", "Redis / Valkey", "node-redis", "lru-cache"]
created: 2026-11-29
updated: 2026-11-29
verified:
review_after: 2027-05-29
generated_by: "claude-opus-5-5 · high · Claude Code (T3 Code)"
levels: [junior, mid, senior]
aliases: [Caching capstone, Jobs API cache layer, Job board caching layer]
tags: [capstone, caching, redis, valkey, http]
---

# Caching Capstone - Jobs API Cache Layer

> [!abstract] What we're building
> The caching layer of the job board's jobs API (`apps/api`): an in-process LRU (L1) in front of a shared Redis/Valkey cache (L2) in front of PostgreSQL, plus the HTTP headers that let browsers and CDNs help.
> It puts the whole topic together: cache-aside, key design, TTLs with jitter, negative entries, invalidation on write with versioned search keys, a stampede lock, serve-stale-while-refreshing, `Cache-Control` recipes and ETags with `304`.

## The project

- **Who it's for:** the job board's API, the day job 42 ("Senior Frontend Engineer") goes viral and thousands of candidates hit the same three endpoints. Names follow [[_Job Board|Job Board]].
- **What it does:** serves `GET /jobs/:id`, `GET /jobs?location=&remote=&tags=` and the admin's `GET /jobs/stats/salary` from cache; `PATCH /jobs/:id` writes PostgreSQL and invalidates everything that could show the old job.
- **Stack (as of 2026-11):** Node 24 + TypeScript 7.0, Hono 4.13 on `@hono/node-server` 2.1, `redis` (node-redis) 6.4 against Valkey 9.2 or Redis 8.12, `lru-cache` 11.5, `pg` 8.23 against PostgreSQL 19.
- **What's stubbed (and who owns the real thing):** the `Job` type stands in for the Zod schema in `packages/validators` ([[_Zod|Zod]] slice); `jobs-repo.ts` and `seed.ts` stand in for `packages/db` ([[_Drizzle ORM|Drizzle ORM]] slice); the admin role check belongs to the [[_Auth Concepts|Auth Concepts]] slice. This slice adds nothing to the domain model; it leaves out `Job.embedding` because no route here returns it.

| Feature | Concept it uses | Learn it in |
|---|---|---|
| One key per question, however it's typed | namespace, schema version, normalise + hash | [[Caching Keys]] |
| Lifetimes tuned in one place, no synchronized expiry | TTL as a staleness bound, jitter | [[Caching TTL and Invalidation]] · [[Caching Stampede Protection]] |
| Hits cost no serialising and no hashing | cache the response bytes + ETag | [[Caching HTTP Validation with ETag]] |
| Redis in front of PostgreSQL, shared by every process | cache-aside, negative caching | [[Caching Patterns]] |
| 100 requests on a cold key → 1 DB read | `SET NX PX` lock with a token, polling | [[Caching Stampede Protection]] |
| Salary stats never make an admin wait | fresh + stale lifetimes, one background refresh | [[Caching Stampede Protection]] |
| Hot keys skip the Redis round trip | in-process LRU (L1), `fetch()` coalescing, short TTL | [[Caching In-Memory LRU vs Redis]] |
| An edit shows up at once, search included | DB first, `DEL`, `INCR` a list version | [[Caching TTL and Invalidation]] |
| Cache never fills up and fails | `maxmemory` + `allkeys-lru` | [[Caching In-Memory LRU vs Redis]] |
| Browsers and CDNs carry most of the load | `Cache-Control` recipes, `ETag`, `304` | [[Caching HTTP Cache-Control]] · [[Caching CDNs and Shared Caches]] |

## The finished shape

```mermaid
flowchart TB
  C["Browser / CDN<br/>Cache-Control + ETag"] --> R["app.ts<br/>Hono routes"]
  R --> S["send-entry.ts<br/>200 or 304"]
  R --> JC["job-cache.ts<br/>reads + invalidation"]
  JC --> L1["local.ts<br/>L1: lru-cache, 10 s"]
  L1 -->|miss| L2["shared.ts<br/>L2: cache-aside + stale"]
  L2 --> LK["lock.ts<br/>SET NX PX + token"]
  L2 --> V[("Valkey / Redis<br/>allkeys-lru")]
  LK --> V
  L2 -->|"miss, lock won"| DB["jobs-repo.ts"] --> PG[("PostgreSQL")]
  JC -->|"PATCH: DEL + INCR"| V
```
*A read stops at the first layer that has a copy. A write goes to PostgreSQL first, then clears the copies it can reach.*[^1][^3]

```text
job-board/
└─ apps/
   └─ api/
      ├─ package.json
      ├─ tsconfig.json
      ├─ src/
      │  ├─ index.ts              # boots one API process
      │  ├─ app.ts                # Hono routes + Cache-Control per route
      │  ├─ jobs/
      │  │  └─ types.ts           # Job, JobSearch, normalizeSearch (stand-in for packages/validators)
      │  ├─ db/
      │  │  ├─ jobs-repo.ts       # SQL + a read counter (stand-in for packages/db)
      │  │  └─ seed.ts            # creates and fills the jobs table
      │  ├─ cache/
      │  │  ├─ keys.ts            # every cache key
      │  │  ├─ ttl.ts             # every lifetime + jitter
      │  │  ├─ entry.ts           # { body, etag }: what every layer stores
      │  │  ├─ redis.ts           # client + eviction-policy check
      │  │  ├─ lock.ts            # the stampede lock
      │  │  ├─ shared.ts          # L2: Redis cache-aside, negative entries, stale serving
      │  │  ├─ local.ts           # L1: in-process LRU
      │  │  └─ job-cache.ts       # the facade routes call
      │  └─ http/
      │     └─ send-entry.ts      # ETag + 304
      └─ test/
         └─ jobs-api.test.ts      # node:test against real PostgreSQL + Redis/Valkey
```

| File | Its job | Why it lives there |
|---|---|---|
| `apps/api/package.json` | dependencies and the `dev`, `check`, `test` scripts | one package per app in the monorepo |
| `apps/api/tsconfig.json` | strict TypeScript for `src` and `test` | shared settings move to `packages/config` later |
| `src/index.ts` | connects Redis and PostgreSQL, starts the server, shuts down cleanly | the only file with side effects at import time |
| `src/app.ts` | routes and the `Cache-Control` of each | HTTP decisions stay in the HTTP layer, not the cache |
| `src/jobs/types.ts` | `Job`, the search types, `normalizeSearch` | the cache **and** the query need the same normaliser, so neither owns it |
| `src/db/jobs-repo.ts` | SQL queries, rows → plain JSON, a read counter | the DB slice replaces it; the counter is how tests prove cache hits |
| `src/db/seed.ts` | creates the table and 4 jobs | runnable alone and imported by tests |
| `src/cache/keys.ts` | builds every key | a rename or version bump is one edit |
| `src/cache/ttl.ts` | every lifetime, jitter | tuned together, overridable in tests |
| `src/cache/entry.ts` | serialise + hash once | every layer stores the same `{ body, etag }` |
| `src/cache/redis.ts` | client type, connect, eviction check | one place knows how we talk to Redis |
| `src/cache/lock.ts` | `withLock()` | a generic tool, no job knowledge |
| `src/cache/shared.ts` | L2 read path | the part every process shares |
| `src/cache/local.ts` | L1 read path | the part each process owns |
| `src/cache/job-cache.ts` | job reads and writes through the cache | routes can't forget to invalidate |
| `src/http/send-entry.ts` | `Cache-Control`, `ETag`, `304` | one helper for every cacheable route |
| `test/jobs-api.test.ts` | 9 end-to-end tests | runs against both Valkey and Redis |

## The build, as a story

Each chapter goes: **we want → first idea → why it breaks → so instead → the file → now we have**.

### Chapter 1: One place for keys and lifetimes

- **We want:** every route to agree on what a key looks like and how long a copy lives.
- **First idea:** build strings where you need them: `` `job:${id}` `` in one route, `` `search:${req.url}` `` in another, `EX 300` sprinkled around.
- **Why it breaks:** `?location=Berlin&tags=React` and `?location=%20berlin&tags=react%20&tags=react` mean the same search but give different URLs, so two keys and two DB reads. Bumping the cached shape means hunting through routes. And keys written in the same second (after a deploy) expire in the same second.
- **So instead:** one file for keys, one for lifetimes. Keys are `app:version:type:id` with colons, because Redis has no namespaces and a shared server needs an app prefix.[^1][^2] Search filters are normalised, then hashed, because very long keys are a bad idea.[^2] Every TTL gets ±10% jitter.

**Create `src/jobs/types.ts`:** the search normaliser lives next to the types, because both the key and the SQL must use its output.
```ts
export function normalizeSearch(q: JobSearch): NormalSearch {
  return {
    location: q.location?.trim().toLowerCase() || null, // " Berlin" → "berlin", "" → null
    remote: q.remote ?? null,
    tags: [...new Set((q.tags ?? []).map((t) => t.trim().toLowerCase()).filter(Boolean))].sort(), // ["React","react "] → ["react"]
  }
}
```

**Create `src/cache/keys.ts`:** every key, so nobody glues strings together at a call site.
```ts
const APP = "jb"    // namespace: can't clash with another app on the same server
const SCHEMA = "v1" // bump when the cached shape changes: old entries are never read again

export const jobKey = (id: number) => `${APP}:${SCHEMA}:job:${id}`             // "jb:v1:job:42"
export const jobListVersionKey = `${APP}:${SCHEMA}:jobs:list-version`          // INCR on every job write

export function jobSearchKey(q: NormalSearch, listVersion: number): string {
  // fixed field order (normalizeSearch builds it), hashed to a short, fixed-length, safe id
  const digest = createHash("sha1").update(JSON.stringify(q)).digest("hex").slice(0, 16)
  return `${APP}:${SCHEMA}:jobs:search:${listVersion}:${digest}`
}
```

**Create `src/cache/ttl.ts`:** each lifetime is a business decision ("how wrong, for how long?"), so they sit side by side.[^1]
```ts
export type Ttl = { fresh: number; stale: number }

export const CACHE_CONFIG = {
  job: { fresh: 300, stale: 0 },          // 5 min; every write deletes it anyway
  search: { fresh: 60, stale: 0 },        // 1 min: new jobs should show up in search fast
  notFound: { fresh: 30, stale: 0 },      // shorter than job, so a newly opened job appears quickly
  salaryStats: { fresh: 60, stale: 600 }, // expensive aggregate: a 10-min-old answer beats a slow one
  // …lockMs, localMs, localMaxChars: Chapters 4 and 6
} satisfies Record<string, Ttl | number>
```
`stale` is the extra time an old copy may still be served while one refresh runs. It's 0 everywhere except the stats (Chapter 5). The not-found lifetime is shorter than the positive one, as Redis advises for "not found" sentinels.[^1]

**Now we have:** both messy searches map to `jb:v1:jobs:search:0:6cdc24af8f15c3c4` (real key from the run), and every lifetime is one edit away.

### Chapter 2: Cache the bytes, not the object

- **We want:** a cache hit that costs almost nothing, and an ETag on every cacheable response.
- **First idea:** cache the `Job` object, and add Hono's built-in `etag()` middleware.
- **Why it breaks:** the middleware works from the finished response: by default it runs SHA-1 over the response body.[^4] So every request, even one that ends in `304`, still runs the handler, serialises the job and hashes it. In a real run the handler ran **2** times for one `200` plus one `304`. Caching the object also means `JSON.stringify` on every hit, and PostgreSQL `Date`s come back from Redis as strings, so a hit and a miss can differ in shape (the gotcha in [[Caching Patterns]]).
- **So instead:** turn the value into its final bytes **once**, when the entry is built, and hash those bytes into a strong ETag right then. Every layer (L1, L2) stores `{ body, etag }`. A strong ETag changes whenever the bytes do, which is exactly a hash of the body.[^5] The repo already converts `Date` to an ISO string, so the shape is fixed before anything is cached.

**Create `src/cache/entry.ts`:**
```ts
export type Entry = { body: string; etag: string }

export function toEntry(value: unknown): Entry {
  const body = JSON.stringify(value)
  // strong ETag: a hash of the exact bytes we send, so same bytes → same tag
  const etag = `"${createHash("sha256").update(body).digest("base64url").slice(0, 27)}"`
  return { body, etag }
}
```

**Now we have:** one object that is both the response body and its validator. Because L2 stores the tag, every API process hands out the **same** ETag for the same entry: in the real run, a tag from process 1 got a `304` from process 2.

### Chapter 3: Redis in front of PostgreSQL, and remembering "not found"

- **We want:** one copy of each job that every API process shares, filled on demand.
- **First idea:** cache-aside in its plainest form: `GET`, on a miss query the DB, `SET … EX`, and skip the `SET` when the job doesn't exist ("nothing to cache").
- **Why it breaks:** a bot walking ids (`/jobs/1000`, `/jobs/1001`…) or a deleted job that's still linked everywhere goes to PostgreSQL on **every** request, because nothing is ever stored for it.
- **So instead:** cache-aside, the default pattern[^1], and store "not found" too, as an entry whose value is `null`, under the shorter `notFound` lifetime.[^1] The stored value is an envelope `{ entry, freshUntil }`; `freshUntil` is for Chapter 5.

**Pattern**
```ts
const hit = await cache.get(key)          // 1. try the copy
if (hit !== null) return decode(hit)
const value = await loadFromDb()          // 2. miss: ask the source of truth
await cache.set(key, encode(value), ttl)  // 3. keep a copy, even when value is "not found"
return value
```

**Create `src/cache/shared.ts`** (the full file comes at the end of Chapter 5): `fill()` loads and stores one key.
```ts
// entry null = "we asked the DB, there is no such job" (a negative entry)
type Stored = { entry: Entry | null; freshUntil: number }

async function fill(key: string, ttl: Ttl, load: Loader): Promise<Entry | null> {
  const entry = await load()
  const t = entry ? ttl : config.notFound // misses get the short not-found lifetime
  const fresh = withJitter(t.fresh)
  const stored: Stored = { entry, freshUntil: Date.now() + fresh * 1000 }
  await redis.set(key, JSON.stringify(stored), { expiration: { type: "EX", value: fresh + t.stale } })
  return entry
}
```

**Create `src/cache/redis.ts`:** connect, and check the server is configured as a cache. With the default `noeviction`, a full Redis returns errors on writes instead of evicting; `allkeys-lru` is the recommended default for a cache.[^6]
```ts
const createRedis = (url: string) => createClient({ url })
export type Redis = ReturnType<typeof createRedis> // the client's exact type, inferred from how we create it

export async function checkEvictionPolicy(redis: Redis): Promise<string | null> {
  try {
    const policy = (await redis.configGet("maxmemory-policy"))["maxmemory-policy"] ?? null
    if (policy === "noeviction") console.warn("cache: maxmemory-policy is noeviction; use allkeys-lru for a cache")
    return policy
  } catch {
    return null // managed services often block CONFIG: nothing to check, not an error
  }
}
```

> [!warning] `ReturnType<typeof createClient>` doesn't type-check
> Annotating the client as `ReturnType<typeof createClient>` failed `tsc` with a long `RespVersions` mismatch (`'2' is not assignable to type '3'`). Inferring the type from our own `createRedis(url)` wrapper fixed it.

**Now we have:** two reads of job 42 → **1** DB read; two reads each of missing job 999 and draft job 45 → **2** DB reads in total, each answered `404` from cache afterwards. Job 42's key had a TTL between 269 and 330 s (300 ± 10%).

### Chapter 4: 100 requests on a cold key, 1 DB read

- **We want:** when job 42's entry is missing (first read, expiry, a write just deleted it), the DB sees one query, not one per waiting request.
- **First idea:** the cache-aside from Chapter 3 as it is.
- **Why it breaks:** every concurrent request sees the same miss and runs the same query. Real run, 100 concurrent requests on a cold key with a 50 ms query: **100** DB reads. A stampede "amplifies the exact load spike caching was supposed to prevent."[^7]
- **So instead:** on a miss, try to take a short lock with `SET lockKey token NX PX 5000`. The winner loads and fills; the others poll the key every 50 ms. The lock is released by a Lua script that deletes it only if it still holds **our** token, so a slow winner never deletes someone else's lock.[^8] Its TTL (5 s) must be longer than the slowest load.[^8]

```mermaid
sequenceDiagram
  participant P1 as API process 1
  participant P2 as API processes 2–4
  participant R as Valkey / Redis
  participant DB as PostgreSQL
  P1->>R: GET jb:v1:job:43 → nil
  P2->>R: GET jb:v1:job:43 → nil
  P1->>R: SET jb:v1:job:43:lock token NX PX 5000 → OK
  P2->>R: SET jb:v1:job:43:lock … NX → nil (lost)
  P1->>DB: SELECT job 43 (the only query)
  P2->>R: poll GET every 50 ms
  P1->>R: SET jb:v1:job:43 envelope EX 300±30
  P1->>R: EVAL release (only if the token matches)
  R-->>P2: hit
```
*One loader across all processes; everyone else waits for its result.*[^8]

**Create `src/cache/lock.ts`:**
```ts
// Delete the lock only if it still holds OUR token: never release someone else's lock.
const RELEASE = `if redis.call("get", KEYS[1]) == ARGV[1] then return redis.call("del", KEYS[1]) else return 0 end`

export const LOST = Symbol("lost") // someone else holds the lock

export async function withLock<T>(redis: Redis, lockKey: string, ttlMs: number, fn: () => Promise<T>): Promise<T | typeof LOST> {
  const token = randomBytes(16).toString("hex") // unique per caller: proves ownership
  const ok = await redis.set(lockKey, token, { condition: "NX", expiration: { type: "PX", value: ttlMs } })
  if (ok === null) return LOST
  try {
    return await fn()
  } finally {
    await redis.eval(RELEASE, { keys: [lockKey], arguments: [token] }) // atomic check-and-delete
  }
}
```
`LOST` is a symbol, not `undefined` or `null`, because `null` is a real answer here ("no such job").

**In `src/cache/shared.ts`**, the miss path:
```ts
// nothing stored: one loader across all processes, everyone else waits for its result
const built = await withLock(redis, lockKey(key), config.lockMs, () => fill(key, ttl, load))
if (built !== LOST) return built
for (let i = 0; i < 50; i++) { // poll for up to ~2.5 s
  await sleep(50)
  const again = await redis.get(key)
  if (again !== null) return (JSON.parse(again) as Stored).entry
}
return load() // the winner died or is very slow: answer from the DB ourselves
```
The last line can query the DB a second time. That's on purpose: a cache lock avoids duplicate work, it doesn't protect correctness, so the loader must be safe to run twice.[^9]

**Now we have:** with L1 added in Chapter 6, 4 API instances × 25 concurrent requests on a cold key → **1** DB read in total, on both Valkey and Redis.

### Chapter 5: Salary stats that never make an admin wait

- **We want:** `GET /jobs/stats/salary`, an aggregate over every open job, to answer fast every time.
- **First idea:** cache it like a job: TTL 60 s, no invalidation (a known delay is fine for statistics).
- **Why it breaks:** every 60 s the key expires and the next admin waits for the full query: **202 ms** in the run (with a 200 ms simulated query). The lock keeps it to one query, but someone still waits.
- **So instead:** give the entry two lifetimes. While `freshUntil` hasn't passed, it's served as is. After that it stays in Redis for `stale` more seconds; a request in that window gets the old value **immediately** and starts one background refresh behind the same lock. This is HTTP's `stale-while-revalidate` idea, in the app.[^10] Redis keeps the key for `fresh + stale` seconds, the longest staleness we accept (here 11 minutes).[^10]

```mermaid
stateDiagram-v2
  direction LR
  [*] --> Fresh: fill() (load + SET EX fresh+stale)
  Fresh --> Stale: freshUntil passes
  Stale --> Fresh: one background refresh (lock winner)
  Stale --> Gone: Redis TTL ends (no traffic)
  Fresh --> Gone: DEL on write, or eviction
  Gone --> Fresh: next request waits for fill()
```
*Only `Gone` makes anyone wait. Jobs and search use `stale: 0`, so for them `Stale` lasts no time at all.*[^10]

**In `src/cache/shared.ts`**, the hit path:
```ts
const raw = await redis.get(key)
if (raw !== null) {
  const stored = JSON.parse(raw) as Stored
  if (Date.now() > stored.freshUntil) {
    // stale but still stored: answer now; the lock keeps it to ONE background refresh
    void withLock(redis, lockKey(key), config.lockMs, () => fill(key, ttl, load)).catch((err) =>
      console.error("cache: background refresh failed", key, err),
    )
  }
  return stored.entry
}
```
`void … .catch()` because nobody awaits the refresh: an unhandled rejection would crash Node.

**Now we have:** real run with fresh 1 s, stale 10 s and a 200 ms query: cold read 202 ms; after an edit and 1.1 s, 10 concurrent reads returned the **old** numbers in 1 ms total; 300 ms later the new average (`avgMax` 90000 → 100000) was served. PostgreSQL saw exactly 2 reads: the cold load and one refresh.

> [!example]- Full code: `apps/api/src/cache/shared.ts`
> ```ts
> // L2: the Redis/Valkey layer every API process shares.
> // Cache-aside + negative caching + a stampede lock + serve-stale-while-refreshing.
> import type { Entry } from "./entry.ts"
> import { lockKey } from "./keys.ts"
> import { LOST, withLock } from "./lock.ts"
> import type { Redis } from "./redis.ts"
> import { withJitter, type CacheConfig, type Ttl } from "./ttl.ts"
>
> // entry null = "we asked the DB, there is no such job" (a negative entry)
> type Stored = { entry: Entry | null; freshUntil: number }
> export type Loader = () => Promise<Entry | null>
>
> const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))
>
> export function createSharedCache(redis: Redis, config: CacheConfig) {
>   // Load from the DB and store the result. Redis keeps it for fresh + stale seconds.
>   async function fill(key: string, ttl: Ttl, load: Loader): Promise<Entry | null> {
>     const entry = await load()
>     const t = entry ? ttl : config.notFound // misses get the short not-found lifetime
>     const fresh = withJitter(t.fresh)
>     const stored: Stored = { entry, freshUntil: Date.now() + fresh * 1000 }
>     await redis.set(key, JSON.stringify(stored), { expiration: { type: "EX", value: fresh + t.stale } })
>     return entry
>   }
>
>   return {
>     async get(key: string, ttl: Ttl, load: Loader): Promise<Entry | null> {
>       const raw = await redis.get(key)
>       if (raw !== null) {
>         const stored = JSON.parse(raw) as Stored
>         if (Date.now() > stored.freshUntil) {
>           // stale but still stored: answer now; the lock keeps it to ONE background refresh
>           void withLock(redis, lockKey(key), config.lockMs, () => fill(key, ttl, load)).catch((err) =>
>             console.error("cache: background refresh failed", key, err),
>           )
>         }
>         return stored.entry
>       }
>
>       // nothing stored: one loader across all processes, everyone else waits for its result
>       const built = await withLock(redis, lockKey(key), config.lockMs, () => fill(key, ttl, load))
>       if (built !== LOST) return built
>       for (let i = 0; i < 50; i++) { // poll for up to ~2.5 s
>         await sleep(50)
>         const again = await redis.get(key)
>         if (again !== null) return (JSON.parse(again) as Stored).entry
>       }
>       return load() // the winner died or is very slow: answer from the DB ourselves
>     },
>   }
> }
> ```

### Chapter 6: A tiny L1 in each process

- **We want:** the hottest keys (job 42 today) answered without even a Redis round trip, and concurrent misses in one process folded into one.
- **First idea:** a `Map<string, Entry>` in the process.
- **Why it breaks:** a `Map` never forgets, so memory grows with every search ever made. Worse, an in-process cache "breaks across multiple stateless services: each instance warms independently, duplicates memory, and cannot be invalidated consistently."[^7] Our write handler can clear its own `Map`, never the other processes'.
- **So instead:** `lru-cache` with three bounds: `max` entries, a `maxSize` budget with a `sizeCalculation` (a search page is far bigger than one job), and a **10 s** TTL.[^3][^11] The short TTL is the only thing that limits how long processes disagree, because nobody can clear another process's L1 (see [[Caching In-Memory LRU vs Redis]]).
  Its `fetch()` calls a `fetchMethod` on a miss, and concurrent fetches for one key "will all be coalesced into a single call".[^3] The per-call `context` option carries which L2 lifetime and which DB loader to use.[^11]

**Pattern**
```ts
const lru = new LRUCache<K, V, Ctx>({
  max: 5_000, ttl: 10_000,                         // bounded by count and by age
  fetchMethod: async (key, _stale, { context }) => context.load(key), // runs once per key, however many callers
})
await lru.fetch(key, { context: { load } })        // miss → fetchMethod; concurrent calls share it
```

**Create `src/cache/local.ts`** (core; the retry loop is below):
```ts
const MISSING = Object.freeze({ missing: true as const }) // lru-cache never stores undefined/null

const lru = new LRUCache<string, Local, Context>({
  max: 5_000,                                                   // entries
  maxSize: config.localMaxChars,                                // AND a size budget: a search page is far bigger than one job
  sizeCalculation: (v) => ("body" in v ? v.body.length : 1),    // every size must be a positive integer
  ttl: config.localMs,                                          // short: nobody can clear other processes' copies
  // L1 miss → L2 (Redis) → DB. Concurrent fetch() calls for one key share ONE call.
  fetchMethod: async (key, _stale, { context }) => (await loadShared(key, context.ttl, context.load)) ?? MISSING,
})
```
`MISSING` exists because `lru-cache` "never stores undefined values"[^3], and a "not found" must be cached in L1 too.

> [!warning] Coalescing in L1 is not enough on its own
> In-process coalescing only protects one process.[^9] Real run with L1 coalescing in front of the naive L2 (no lock): 4 instances × 25 requests → **4** DB reads. That's why Chapter 4's Redis lock stays.

> [!warning] Deleting a key mid-fetch rejects the fetch
> The first test run of "edit while a read is in flight" returned **500**: the write called `lru.delete(key)` while a `fetch()` for that key was running, and `lru-cache` rejected it with `Error: deleted`. The docs say so: if the key "is evicted or deleted before the `fetchMethod` resolves … the promise returned by `fetch()` will reject".[^11]
> `ignoreFetchAbort: true` is not the fix: in a scratch test it resolved `undefined` and then stored the old value **after** the delete. The fix is to fetch once more when our own delete caused the rejection:

```ts
let deletes = 0 // bumps on every invalidation in this process

async get(key: string, ttl: Ttl, load: Loader): Promise<Entry | null> {
  for (let attempt = 1; ; attempt++) {
    const deletesBefore = deletes
    try {
      const v = await lru.fetch(key, { context: { ttl, load } })
      return v === undefined || !("body" in v) ? null : v
    } catch (err) {
      // delete() during an in-flight fetch makes that fetch reject ("deleted").
      // That's our own invalidation, not a failure: fetch once more, now past the write.
      if (attempt === 1 && deletes !== deletesBefore) continue
      throw err
    }
  }
},
```

**Now we have:** repeat reads in a process never leave it for 10 s, and the in-flight-edit test returns `200`.

> [!example]- Full code: `apps/api/src/cache/local.ts`
> ```ts
> // L1: a small in-process LRU in front of L2. Each API process has its own.
> import { LRUCache } from "lru-cache"
> import type { Entry } from "./entry.ts"
> import type { Loader } from "./shared.ts"
> import type { CacheConfig, Ttl } from "./ttl.ts"
>
> const MISSING = Object.freeze({ missing: true as const }) // lru-cache never stores undefined/null
> type Local = Entry | typeof MISSING
> type Context = { ttl: Ttl; load: Loader } // per-call data for fetchMethod: which L2 lifetime, which DB loader
>
> export type LoadShared = (key: string, ttl: Ttl, load: Loader) => Promise<Entry | null>
>
> export function createLocalCache(config: CacheConfig, loadShared: LoadShared) {
>   const lru = new LRUCache<string, Local, Context>({
>     max: 5_000,                                                   // entries
>     maxSize: config.localMaxChars,                                // AND a size budget: a search page is far bigger than one job
>     sizeCalculation: (v) => ("body" in v ? v.body.length : 1),    // every size must be a positive integer
>     ttl: config.localMs,                                          // short: nobody can clear other processes' copies
>     // L1 miss → L2 (Redis) → DB. Concurrent fetch() calls for one key share ONE call.
>     fetchMethod: async (key, _stale, { context }) => (await loadShared(key, context.ttl, context.load)) ?? MISSING,
>   })
>   let deletes = 0 // bumps on every invalidation in this process
>
>   return {
>     async get(key: string, ttl: Ttl, load: Loader): Promise<Entry | null> {
>       for (let attempt = 1; ; attempt++) {
>         const deletesBefore = deletes
>         try {
>           const v = await lru.fetch(key, { context: { ttl, load } })
>           return v === undefined || !("body" in v) ? null : v
>         } catch (err) {
>           // delete() during an in-flight fetch makes that fetch reject ("deleted").
>           // That's our own invalidation, not a failure: fetch once more, now past the write.
>           if (attempt === 1 && deletes !== deletesBefore) continue
>           throw err
>         }
>       }
>     },
>     delete(key: string) {
>       deletes++
>       lru.delete(key) // this process only
>     },
>   }
> }
> ```

### Chapter 7: Writes that clear every copy they can reach

- **We want:** an employer's edit to job 42 visible right away: on its page and in every search that lists it.
- **First idea:** after the `UPDATE`, overwrite `jb:v1:job:42` with the new row.
- **Why it breaks:** two concurrent writers can finish in the wrong order and leave the older row cached, and the search pages that contain job 42 still hold their own copies. Finding "every search page that lists job 42" would mean scanning keys.
- **So instead:** DB first, then delete, as Redis recommends ("delete the cache key rather than rewriting it").[^1] For search, don't find the pages: bump a **list version** that is part of every search key, so old pages are never read again and expire on their own TTL (see [[Caching TTL and Invalidation]]). Then drop this process's L1 copy.

```mermaid
sequenceDiagram
  participant E as Employer
  participant A as API process A
  participant R as Valkey / Redis
  participant DB as PostgreSQL
  participant B as API process B
  E->>A: PATCH /jobs/42 {title}
  A->>DB: UPDATE jobs … RETURNING
  A->>R: DEL jb:v1:job:42
  A->>R: INCR jb:v1:jobs:list-version
  A->>A: L1 delete jb:v1:job:42
  A-->>E: 200, Cache-Control: no-store
  Note over B: B's L1 still holds the old job 42 for up to 10 s
  Note over B: B's next search reads the new version, so it misses and reloads
```
*Redis is cleared for everyone; L1 only in the process that took the write. Search is fresh everywhere at once, because its key changed.*[^1]

**Create `src/cache/job-cache.ts`:** the only file routes call, so no route can read around the cache or forget to invalidate.
```ts
async searchJobs(q: JobSearch): Promise<Entry> {
  const normal = normalizeSearch(q)                     // normalise ONCE: the key and the query use the same object
  const version = Number((await redis.get(jobListVersionKey)) ?? 0)
  const entry = await local.get(jobSearchKey(normal, version), config.search, async () =>
    toEntry(await repo.searchJobs(normal)),
  )
  return entry ?? toEntry([])                           // a search always has a body (an empty list at worst)
},

async updateJob(id: number, patch: JobPatch): Promise<Job | null> {
  const job = await repo.updateJob(id, patch)          // 1. DB first: it is the truth
  if (!job) return null
  await redis.del(jobKey(id))                           // 2. drop the entity in L2, for every process
  await redis.incr(jobListVersionKey)                   // 3. retire every cached search page at once
  local.delete(jobKey(id))                              // 4. and this process's L1 copy
  return job
},
```
The salary stats are deliberately **not** invalidated here: they're TTL-only, so an edit shows up there within fresh + stale seconds.

> [!warning] What this still doesn't fix
> The delete-then-stale-set race from [[Caching TTL and Invalidation]]: a reader that loaded the old row just before the write can `SET` it just after the `DEL`. The TTL (300 s ± 10%) caps how long that lasts. And process B's L1 disagrees for up to 10 s: in the real two-process run, B still said "Senior Frontend Engineer" right after the edit, and "Senior Frontend Engineer (React)" 10.5 s later.

**Now we have:** after a `PATCH`, the same process returns the new title at once; a search after an edit to job 44 cost one new DB read, and Redis briefly held both versions of the page (the old one just waits for its TTL).

> [!example]- Full code: `apps/api/src/cache/job-cache.ts`
> ```ts
> // The only file routes talk to: every job read goes through the cache here,
> // and every job write invalidates here, so no route can forget either.
> import type { JobsRepo } from "../db/jobs-repo.ts"
> import { normalizeSearch, type Job, type JobPatch, type JobSearch } from "../jobs/types.ts"
> import { toEntry, type Entry } from "./entry.ts"
> import { jobKey, jobListVersionKey, jobSearchKey, salaryStatsKey } from "./keys.ts"
> import { createLocalCache } from "./local.ts"
> import type { Redis } from "./redis.ts"
> import { createSharedCache } from "./shared.ts"
> import { CACHE_CONFIG, type CacheConfig } from "./ttl.ts"
>
> export type JobCache = ReturnType<typeof createJobCache>
>
> export function createJobCache(redis: Redis, repo: JobsRepo, config: CacheConfig = CACHE_CONFIG) {
>   const shared = createSharedCache(redis, config)          // L2: one copy for all processes
>   const local = createLocalCache(config, shared.get)       // L1: this process, in front of L2
>
>   return {
>     getJob(id: number): Promise<Entry | null> {
>       return local.get(jobKey(id), config.job, async () => {
>         const job = await repo.findJob(id)
>         return job ? toEntry(job) : null                    // null → a short negative entry
>       })
>     },
>
>     async searchJobs(q: JobSearch): Promise<Entry> {
>       const normal = normalizeSearch(q)                     // normalise ONCE: the key and the query use the same object
>       const version = Number((await redis.get(jobListVersionKey)) ?? 0)
>       const entry = await local.get(jobSearchKey(normal, version), config.search, async () =>
>         toEntry(await repo.searchJobs(normal)),
>       )
>       return entry ?? toEntry([])                           // a search always has a body (an empty list at worst)
>     },
>
>     async getSalaryStats(): Promise<Entry> {
>       // TTL only, no invalidation: a salary edit shows up here within fresh + stale seconds
>       const entry = await local.get(salaryStatsKey, config.salaryStats, async () => toEntry(await repo.salaryStats()))
>       return entry ?? toEntry([])
>     },
>
>     async updateJob(id: number, patch: JobPatch): Promise<Job | null> {
>       const job = await repo.updateJob(id, patch)          // 1. DB first: it is the truth
>       if (!job) return null
>       await redis.del(jobKey(id))                           // 2. drop the entity in L2, for every process
>       await redis.incr(jobListVersionKey)                   // 3. retire every cached search page at once
>       local.delete(jobKey(id))                              // 4. and this process's L1 copy
>       return job
>     },
>   }
> }
> ```

### Chapter 8: Let browsers and CDNs do most of the work

- **We want:** most requests never to reach `apps/api` at all, without ever sharing admin data or serving stale writes forever.
- **First idea:** no `Cache-Control` header ("the browser won't cache it") or one header for every route.
- **Why it breaks:** without a header, caches may still store responses with a **heuristic** lifetime, so MDN says basically all responses should send `Cache-Control`.[^12] One header for everything either shares admin data (if it's public) or wastes every cache (if it's `no-store`).
- **So instead:** one recipe per route, from [[Caching HTTP Cache-Control]], and an ETag on every cacheable `200`, so a revalidation costs a `304` with no body.[^5]

| Route | `Cache-Control` | Why |
|---|---|---|
| `GET /jobs/:id` | `max-age=60, s-maxage=300, stale-while-revalidate=60, stale-if-error=86400` | public; browsers check back each minute, the CDN every 5, and the CDN can ride out an outage[^10][^12] |
| `GET /jobs?…` | `no-cache` | stored, but revalidated every time: new jobs show up, and an unchanged page is a `304`[^12] |
| `GET /jobs/stats/salary` | `private, no-cache` | admin data must never land in a shared cache[^12] |
| `404` | `max-age=30` | explicit, matching the not-found TTL, instead of a heuristic |
| `PATCH /jobs/:id` | `no-store` | a write's response is nobody's to reuse |

**Create `src/http/send-entry.ts`:** set the headers **before** the `304` branch, because a `304` must carry the `Cache-Control` and `ETag` a `200` would have had.[^5][^4] `If-None-Match` uses weak comparison, so `W/"x"` matches `"x"`.[^5]
```ts
export function etagMatches(ifNoneMatch: string | undefined, etag: string): boolean {
  if (!ifNoneMatch) return false
  if (ifNoneMatch.trim() === "*") return true
  return ifNoneMatch.split(",").some((t) => t.trim().replace(/^W\//, "") === etag)
}

export function sendEntry(c: Context, entry: Entry, cacheControl: string): Response {
  c.header("Cache-Control", cacheControl) // set BEFORE the 304 branch: a 304 must carry it too
  c.header("ETag", entry.etag)
  if (etagMatches(c.req.header("If-None-Match"), entry.etag)) {
    return c.body(null, 304) // headers only: no body, no serialising, no hashing
  }
  return c.body(entry.body, 200, { "Content-Type": "application/json; charset=UTF-8" })
}
```

**Create `src/app.ts`:** the routes, built by a function so each test (and each process) gets its own app and its own L1. `c.req.queries("tags")` reads repeated `?tags=` values, and `:id{[0-9]+}` keeps `/jobs/stats/salary` from matching the id route.[^13]
```ts
app.get("/jobs/:id{[0-9]+}", async (c) => {
  const entry = await cache.getJob(Number(c.req.param("id")))
  if (!entry) {
    c.header("Cache-Control", CACHE_CONTROL.notFound)
    return c.json({ error: "job not found" }, 404)
  }
  return sendEntry(c, entry, CACHE_CONTROL.job)
})
```

> [!tip] The CDN is the copy you can't delete
> A `PATCH` clears Redis, but browsers and CDNs that already hold `/jobs/42` keep it. A cache only invalidates a URL when the unsafe request passes **through** it, which "does not guarantee that all appropriate responses are invalidated globally".[^14] So the job route's lifetimes are the worst case you accept: up to `s-maxage` + `stale-while-revalidate` = 6 minutes at the CDN.[^10] If that's too long, purge through the CDN's API ([[Caching CDNs and Shared Caches]]).

**Now we have:** real responses from the running server:

| Request | Status | Headers |
|---|---|---|
| `GET /jobs/42` (process 1) | 200, 309 bytes | `cache-control: max-age=60, s-maxage=300, stale-while-revalidate=60, stale-if-error=86400` · `etag: "9iMHj7CePa40Ugr_i1PBSF-qm63"` |
| same, `If-None-Match: "9iMHj7Ce…"` (process **2**) | 304, no body | the same `cache-control` and `etag` |
| `GET /jobs?location=Berlin&tags=React` | 200 | `cache-control: no-cache` · `etag: "8mEHJK-r…"` |
| `GET /jobs/999` | 404 | `cache-control: max-age=30` |
| `PATCH /jobs/42` | 200 | `cache-control: no-store` |

> [!example]- Full code: `apps/api/src/http/send-entry.ts`
> ```ts
> // One helper for every cacheable JSON route, so no route forgets Cache-Control or the ETag.
> import type { Context } from "hono"
> import type { Entry } from "../cache/entry.ts"
>
> // If-None-Match may list several tags, or "*". Weak comparison: ignore a W/ prefix.
> export function etagMatches(ifNoneMatch: string | undefined, etag: string): boolean {
>   if (!ifNoneMatch) return false
>   if (ifNoneMatch.trim() === "*") return true
>   return ifNoneMatch.split(",").some((t) => t.trim().replace(/^W\//, "") === etag)
> }
>
> export function sendEntry(c: Context, entry: Entry, cacheControl: string): Response {
>   c.header("Cache-Control", cacheControl) // set BEFORE the 304 branch: a 304 must carry it too
>   c.header("ETag", entry.etag)
>   if (etagMatches(c.req.header("If-None-Match"), entry.etag)) {
>     return c.body(null, 304) // headers only: no body, no serialising, no hashing
>   }
>   return c.body(entry.body, 200, { "Content-Type": "application/json; charset=UTF-8" })
> }
> ```

> [!example]- Full code: `apps/api/src/app.ts`
> ```ts
> // The jobs API routes. Dependencies come in as arguments, so tests (and each
> // API process) build their own app with their own L1 cache.
> import { Hono } from "hono"
> import type { JobCache } from "./cache/job-cache.ts"
> import { sendEntry } from "./http/send-entry.ts"
> import type { JobPatch } from "./jobs/types.ts"
>
> export const CACHE_CONTROL = {
>   // public job: browser 60 s, CDN 5 min, CDN may serve it stale briefly while refreshing or during outages
>   job: "max-age=60, s-maxage=300, stale-while-revalidate=60, stale-if-error=86400",
>   // search must show new jobs fast: store it, but check back every time (cheap: a 304)
>   search: "no-cache",
>   // admin analytics: never in a shared cache (the auth slice adds the role check)
>   stats: "private, no-cache",
>   // an explicit lifetime for 404s too, or caches may pick a heuristic one
>   notFound: "max-age=30",
>   write: "no-store",
> }
>
> export function createApp(cache: JobCache) {
>   const app = new Hono()
>
>   app.get("/jobs/stats/salary", async (c) => sendEntry(c, await cache.getSalaryStats(), CACHE_CONTROL.stats))
>
>   app.get("/jobs/:id{[0-9]+}", async (c) => {
>     const entry = await cache.getJob(Number(c.req.param("id")))
>     if (!entry) {
>       c.header("Cache-Control", CACHE_CONTROL.notFound)
>       return c.json({ error: "job not found" }, 404)
>     }
>     return sendEntry(c, entry, CACHE_CONTROL.job)
>   })
>
>   app.get("/jobs", async (c) => {
>     const remote = c.req.query("remote")
>     const entry = await cache.searchJobs({
>       location: c.req.query("location"),
>       remote: remote === undefined ? undefined : remote === "true",
>       tags: c.req.queries("tags") ?? [],                      // ?tags=react&tags=node
>     })
>     return sendEntry(c, entry, CACHE_CONTROL.search)
>   })
>
>   app.patch("/jobs/:id{[0-9]+}", async (c) => {
>     const body = (await c.req.json()) as Record<string, unknown>
>     const patch: JobPatch = {}                                // the validators slice owns the real Zod check
>     if (typeof body.title === "string") patch.title = body.title
>     if (typeof body.salaryMin === "number") patch.salaryMin = body.salaryMin
>     if (typeof body.salaryMax === "number") patch.salaryMax = body.salaryMax
>     const job = await cache.updateJob(Number(c.req.param("id")), patch)
>     c.header("Cache-Control", CACHE_CONTROL.write)
>     return job ? c.json(job) : c.json({ error: "job not found" }, 404)
>   })
>
>   return app
> }
> ```

### Chapter 9: Boot, shut down, and prove it

- **We want:** a process that starts with a correctly configured cache, stops without dropping commands, and tests that prove each claim above.
- **First idea:** connect at import time in every module and kill the process on deploy; test by clicking around.
- **Why it breaks:** module-level connections make it impossible to run two "processes" in one test or to inject a slow DB. Killing the process can cut off in-flight commands. Clicking can't show "1 DB read for 100 requests".
- **So instead:** `index.ts` is the only file with side effects. It warns if the eviction policy is wrong, and on `SIGINT` closes the HTTP server (Hono's `serve()` returns the `node:http` server, so closing it is up to us[^13]), then `redis.close()`, which waits for pending commands, where `destroy()` would reject them.[^15]
  Tests use Hono's `app.request()`, which needs no running server[^13], and a `JobsRepo` that counts every `SELECT`.

**Create `src/index.ts`:**
```ts
const redis = await connectRedis(process.env.REDIS_URL ?? "redis://localhost:6379")
console.log("cache eviction policy:", await checkEvictionPolicy(redis))
const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL })

const app = createApp(createJobCache(redis, createJobsRepo(pool)))
```

**Create `test/jobs-api.test.ts`:** each `boot()` is one "API process": its own Redis connection and its own L1, sharing the DB and its read counter.
```ts
async function boot(opts: { delayMs?: number; config?: Partial<CacheConfig> } = {}) {
  const client = await connectRedis(REDIS_URL)
  clients.push(client)
  const r = opts.delayMs ? slow(repo, opts.delayMs) : repo
  return createApp(createJobCache(client, r, { ...CACHE_CONFIG, ...opts.config }))
}

test("stampede: 4 processes x 25 concurrent requests on a cold key -> 1 DB read", async () => {
  const apps = await Promise.all([1, 2, 3, 4].map(() => boot({ delayMs: 50 })))
  const res = await Promise.all(apps.flatMap((app) => Array.from({ length: 25 }, () => app.request("/jobs/43"))))
  assert.ok(res.every((r) => r.status === 200))
  assert.equal(repo.reads, 1)
})
```

**Now we have:** 9 passing tests on Valkey and on Redis, and a server that logs `cache eviction policy: allkeys-lru` on start and exits with code 0 on `Ctrl+C`.

> [!example]- Full code: `apps/api/src/index.ts`
> ```ts
> // Boots one API process: `tsx src/index.ts`. Run several to see L2 shared between them.
> import { serve } from "@hono/node-server"
> import pg from "pg"
> import { createApp } from "./app.ts"
> import { createJobCache } from "./cache/job-cache.ts"
> import { checkEvictionPolicy, connectRedis } from "./cache/redis.ts"
> import { createJobsRepo } from "./db/jobs-repo.ts"
>
> const redis = await connectRedis(process.env.REDIS_URL ?? "redis://localhost:6379")
> console.log("cache eviction policy:", await checkEvictionPolicy(redis))
> const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL })
>
> const app = createApp(createJobCache(redis, createJobsRepo(pool)))
> const server = serve({ fetch: app.fetch, port: Number(process.env.PORT ?? 3001) }, (info) =>
>   console.log(`jobs API on http://localhost:${info.port}`),
> )
>
> // graceful shutdown: stop taking requests, then close the connections
> process.on("SIGINT", () => {
>   server.close(async () => {
>     await redis.close() // waits for pending commands; destroy() would reject them
>     await pool.end()
>     process.exit(0)
>   })
> })
> ```

> [!example]- Full code: `apps/api/test/jobs-api.test.ts`
> ```ts
> // End-to-end tests for the cached jobs API against real PostgreSQL and Redis/Valkey.
> // Run: REDIS_URL=redis://localhost:6379 DATABASE_URL=postgres://… npm test
> import assert from "node:assert/strict"
> import { after, before, beforeEach, test } from "node:test"
> import pg from "pg"
> import { createApp } from "../src/app.ts"
> import { createJobCache } from "../src/cache/job-cache.ts"
> import { jobKey, salaryStatsKey } from "../src/cache/keys.ts"
> import { checkEvictionPolicy, connectRedis, type Redis } from "../src/cache/redis.ts"
> import { CACHE_CONFIG, type CacheConfig } from "../src/cache/ttl.ts"
> import { createJobsRepo, type JobsRepo } from "../src/db/jobs-repo.ts"
> import { seed } from "../src/db/seed.ts"
>
> const REDIS_URL = process.env.REDIS_URL ?? "redis://localhost:6379"
> const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL })
> const clients: Redis[] = []
> let redis: Redis
> let repo: JobsRepo
>
> const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))
>
> // A slow DB, so concurrent requests really overlap.
> function slow(base: JobsRepo, ms: number): JobsRepo {
>   return {
>     get reads() { return base.reads },
>     findJob: async (id) => { await sleep(ms); return base.findJob(id) },
>     searchJobs: async (q) => { await sleep(ms); return base.searchJobs(q) },
>     salaryStats: async () => { await sleep(ms); return base.salaryStats() },
>     updateJob: (id, patch) => base.updateJob(id, patch),
>   }
> }
>
> // One "API process": its own Redis connection, its own L1. The DB (and its read counter) is shared.
> async function boot(opts: { delayMs?: number; config?: Partial<CacheConfig> } = {}) {
>   const client = await connectRedis(REDIS_URL)
>   clients.push(client)
>   const r = opts.delayMs ? slow(repo, opts.delayMs) : repo
>   return createApp(createJobCache(client, r, { ...CACHE_CONFIG, ...opts.config }))
> }
>
> before(async () => { redis = await connectRedis(REDIS_URL) })
> beforeEach(async () => {
>   await seed(pool)
>   await redis.flushDb()
>   repo = createJobsRepo(pool) // fresh read counter
> })
> after(async () => {
>   for (const c of [redis, ...clients]) c.destroy()
>   await pool.end()
> })
>
> test("job detail: the second read is a hit (1 DB read), stored with a jittered TTL", async () => {
>   const app = await boot()
>   const a = await app.request("/jobs/42")
>   const b = await app.request("/jobs/42")
>   assert.equal(a.status, 200)
>   assert.equal(b.status, 200)
>   assert.deepEqual(await a.json(), await b.json()) // a hit has the same shape as a miss
>   assert.equal(repo.reads, 1)
>   const ttl = await redis.ttl(jobKey(42))
>   assert.ok(ttl >= 269 && ttl <= 330, `ttl ${ttl}`)
> })
>
> test("unknown and draft jobs: 404 with an explicit Cache-Control, cached as a short negative entry", async () => {
>   const app = await boot()
>   for (const id of [999, 999, 45, 45]) {
>     const res = await app.request(`/jobs/${id}`)
>     assert.equal(res.status, 404)
>     assert.equal(res.headers.get("cache-control"), "max-age=30")
>   }
>   assert.equal(repo.reads, 2) // one per id
>   const stored = JSON.parse((await redis.get(jobKey(999)))!)
>   assert.equal(stored.entry, null)
>   assert.ok((await redis.ttl(jobKey(999))) <= 33)
> })
>
> test("ETag: 304 with no body and the same headers; weak match; a new tag after an edit", async () => {
>   const app = await boot()
>   const first = await app.request("/jobs/42")
>   const etag = first.headers.get("etag")!
>   assert.match(etag, /^"[A-Za-z0-9_-]{27}"$/)
>
>   const same = await app.request("/jobs/42", { headers: { "If-None-Match": etag } })
>   assert.equal(same.status, 304)
>   assert.equal(await same.text(), "")
>   assert.equal(same.headers.get("etag"), etag)
>   assert.equal(same.headers.get("cache-control"), first.headers.get("cache-control"))
>
>   const weak = await app.request("/jobs/42", { headers: { "If-None-Match": `W/${etag}` } })
>   assert.equal(weak.status, 304)
>
>   const patch = await app.request("/jobs/42", {
>     method: "PATCH", body: JSON.stringify({ title: "Senior Frontend Engineer (React)" }),
>     headers: { "Content-Type": "application/json" },
>   })
>   assert.equal(patch.status, 200)
>   assert.equal(patch.headers.get("cache-control"), "no-store")
>
>   const changed = await app.request("/jobs/42", { headers: { "If-None-Match": etag } })
>   assert.equal(changed.status, 200)
>   assert.notEqual(changed.headers.get("etag"), etag)
>   assert.equal((await changed.json()).title, "Senior Frontend Engineer (React)")
> })
>
> test("search: messy spellings share one key and one DB read; an edit retires every search page", async () => {
>   const app = await boot()
>   const a = await app.request("/jobs?location=Berlin&tags=React")
>   const b = await app.request("/jobs?location=%20berlin&tags=react%20&tags=react")
>   assert.deepEqual((await a.json()).map((j: { id: number }) => j.id), [42])
>   assert.deepEqual((await b.json()).map((j: { id: number }) => j.id), [42])
>   assert.equal(repo.reads, 1)
>   assert.equal(a.headers.get("cache-control"), "no-cache")
>
>   await app.request("/jobs/44", { method: "PATCH", body: JSON.stringify({ salaryMax: 42000 }), headers: { "Content-Type": "application/json" } })
>   await app.request("/jobs?location=Berlin&tags=React")
>   assert.equal(repo.reads, 2) // list version bumped: the old page is never read again
>   assert.equal((await redis.keys("jb:v1:jobs:search:*")).length, 2) // old page waits for its TTL
> })
>
> test("stampede: 4 processes x 25 concurrent requests on a cold key -> 1 DB read", async () => {
>   const apps = await Promise.all([1, 2, 3, 4].map(() => boot({ delayMs: 50 })))
>   const res = await Promise.all(apps.flatMap((app) => Array.from({ length: 25 }, () => app.request("/jobs/43"))))
>   assert.ok(res.every((r) => r.status === 200))
>   assert.equal(repo.reads, 1)
> })
>
> test("a write during an in-flight read: the read still succeeds", async () => {
>   const app = await boot({ delayMs: 100 })
>   const reading = app.request("/jobs/42")
>   await sleep(20)
>   await app.request("/jobs/42", { method: "PATCH", body: JSON.stringify({ title: "Renamed" }), headers: { "Content-Type": "application/json" } })
>   const res = await reading
>   assert.equal(res.status, 200) // without the retry in local.ts this was a 500 ("deleted")
> })
>
> test("L1 across processes: B keeps the old title until its L1 TTL ends", async () => {
>   const config = { localMs: 300 }
>   const a = await boot({ config })
>   const b = await boot({ config })
>   await b.request("/jobs/42") // B's L1 now holds job 42
>   await a.request("/jobs/42", { method: "PATCH", body: JSON.stringify({ title: "Renamed by A" }), headers: { "Content-Type": "application/json" } })
>   assert.equal((await (await a.request("/jobs/42")).json()).title, "Renamed by A")   // A cleared its own L1
>   assert.equal((await (await b.request("/jobs/42")).json()).title, "Senior Frontend Engineer") // B can't hear A
>   await sleep(350)
>   assert.equal((await (await b.request("/jobs/42")).json()).title, "Renamed by A")   // healed by the short L1 TTL
> })
>
> test("salary stats: a stale copy is served instantly while ONE background refresh runs", async () => {
>   const config = { salaryStats: { fresh: 1, stale: 10 }, localMs: 50 }
>   const app = await boot({ delayMs: 200, config })
>   let t = performance.now()
>   const cold = await (await app.request("/jobs/stats/salary")).json()
>   const coldMs = performance.now() - t
>   assert.ok(coldMs >= 200, `cold ${coldMs}`)
>   assert.equal(cold.find((s: { seniority: string }) => s.seniority === "senior").avgMax, 90000)
>   assert.equal((await app.request("/jobs/stats/salary")).headers.get("cache-control"), "private, no-cache")
>
>   await app.request("/jobs/42", { method: "PATCH", body: JSON.stringify({ salaryMax: 100000 }), headers: { "Content-Type": "application/json" } })
>   await sleep(1100) // now stale (fresh 1 s), still stored (fresh + stale = 11 s)
>
>   t = performance.now()
>   type Stats = { seniority: string; avgMax: number }[]
>   const stale = await Promise.all(Array.from({ length: 10 }, async () => (await app.request("/jobs/stats/salary")).json() as Promise<Stats>))
>   const staleMs = performance.now() - t
>   assert.ok(staleMs < 100, `stale ${staleMs}`) // nobody waited for the 200 ms query
>   assert.ok(stale.every((s) => s.find((x) => x.seniority === "senior")?.avgMax === 90000))
>
>   await sleep(300) // the single refresh finishes
>   const fresh = await (await app.request("/jobs/stats/salary")).json()
>   assert.equal(fresh.find((s: { seniority: string }) => s.seniority === "senior").avgMax, 100000)
>   assert.equal(repo.reads, 2) // cold load + ONE refresh
>   assert.ok((await redis.ttl(salaryStatsKey)) > 1)
>   console.log(`# stats timings: cold ${coldMs.toFixed(0)} ms, 10 stale reads ${staleMs.toFixed(0)} ms`)
> })
>
> test("the cache server evicts instead of failing when full", async () => {
>   assert.equal(await checkEvictionPolicy(redis), "allkeys-lru")
> })
> ```

## The rest of the files

> [!example]- Full code: `apps/api/package.json`
> ```json
> {
>   "name": "@job-board/api",
>   "private": true,
>   "type": "module",
>   "scripts": {
>     "dev": "tsx watch src/index.ts",
>     "check": "tsc --noEmit -p .",
>     "test": "tsx --test test/*.test.ts"
>   },
>   "dependencies": {
>     "@hono/node-server": "^2.1.11",
>     "hono": "^4.13.23",
>     "lru-cache": "^11.5.4",
>     "pg": "^8.23.1",
>     "redis": "^6.4.0"
>   },
>   "devDependencies": {
>     "@types/node": "^26.6.11",
>     "@types/pg": "^8.23.1",
>     "tsx": "^4.23.15",
>     "typescript": "^7.0.2"
>   }
> }
> ```

> [!example]- Full code: `apps/api/tsconfig.json`
> ```json
> {
>   "compilerOptions": {
>     "target": "es2023",
>     "module": "nodenext",
>     "moduleResolution": "nodenext",
>     "strict": true,
>     "noEmit": true,
>     "skipLibCheck": true,
>     "allowImportingTsExtensions": true,
>     "types": ["node"]
>   },
>   "include": ["src/**/*.ts", "test/**/*.ts"]
> }
> ```

> [!example]- Full code: `apps/api/src/jobs/types.ts`
> ```ts
> // Stand-in for packages/validators: the Zod slice owns the real Job schema.
> // Field names follow the Job Board domain model (embedding left out: this slice never reads it).
> export type Seniority = "junior" | "mid" | "senior" | "lead"
>
> export type Job = {
>   id: number
>   companyId: number
>   title: string
>   description: string
>   location: string
>   remote: boolean
>   seniority: Seniority
>   salaryMin: number
>   salaryMax: number
>   currency: string
>   tags: string[]
>   postedAt: string // ISO string, never a Date: a cache hit must have the same shape as a miss
>   status: "draft" | "open" | "closed"
> }
>
> export type JobPatch = Partial<Pick<Job, "title" | "salaryMin" | "salaryMax">>
>
> // What the search route accepts, exactly as the user typed it.
> export type JobSearch = { location?: string; remote?: boolean; tags?: string[] }
>
> // The same search after normalising: one spelling per meaning.
> export type NormalSearch = { location: string | null; remote: boolean | null; tags: string[] }
>
> export function normalizeSearch(q: JobSearch): NormalSearch {
>   return {
>     location: q.location?.trim().toLowerCase() || null, // " Berlin" → "berlin", "" → null
>     remote: q.remote ?? null,
>     tags: [...new Set((q.tags ?? []).map((t) => t.trim().toLowerCase()).filter(Boolean))].sort(), // ["React","react "] → ["react"]
>   }
> }
>
> export type SalaryStats = { seniority: Seniority; jobs: number; avgMin: number; avgMax: number }[]
> ```

> [!example]- Full code: `apps/api/src/db/jobs-repo.ts`
> ```ts
> // Stand-in for packages/db: the Drizzle ORM slice owns the real schema and queries.
> // Plain SQL with pg here, so this slice runs alone against PostgreSQL.
> import type { Pool } from "pg"
> import type { Job, JobPatch, NormalSearch, SalaryStats } from "../jobs/types.ts"
>
> export type JobsRepo = {
>   findJob(id: number): Promise<Job | null>
>   searchJobs(q: NormalSearch): Promise<Job[]>
>   salaryStats(): Promise<SalaryStats>
>   updateJob(id: number, patch: JobPatch): Promise<Job | null>
>   readonly reads: number // how many SELECTs reached PostgreSQL: the number every test checks
> }
>
> const COLUMNS = `id, company_id, title, description, location, remote, seniority,
>   salary_min, salary_max, currency, tags, posted_at, status`
>
> type Row = {
>   id: number; company_id: number; title: string; description: string; location: string
>   remote: boolean; seniority: Job["seniority"]; salary_min: number; salary_max: number
>   currency: string; tags: string[]; posted_at: Date; status: Job["status"]
> }
>
> // One place turns DB rows into plain JSON-safe objects (Date → ISO string).
> const toJob = (r: Row): Job => ({
>   id: r.id, companyId: r.company_id, title: r.title, description: r.description,
>   location: r.location, remote: r.remote, seniority: r.seniority,
>   salaryMin: r.salary_min, salaryMax: r.salary_max, currency: r.currency,
>   tags: r.tags, postedAt: r.posted_at.toISOString(), status: r.status,
> })
>
> export function createJobsRepo(pool: Pool): JobsRepo {
>   let reads = 0
>   return {
>     get reads() { return reads },
>
>     async findJob(id) {
>       reads++
>       const { rows } = await pool.query<Row>(`select ${COLUMNS} from jobs where id = $1 and status = 'open'`, [id])
>       return rows[0] ? toJob(rows[0]) : null
>     },
>
>     async searchJobs(q) {
>       reads++
>       // the SAME normalised object that built the cache key: lowercase location and tags
>       const { rows } = await pool.query<Row>(
>         `select ${COLUMNS} from jobs
>          where status = 'open'
>            and ($1::text is null or lower(location) = $1)
>            and ($2::boolean is null or remote = $2)
>            and tags @> $3::text[]
>          order by posted_at desc, id
>          limit 50`,
>         [q.location, q.remote, q.tags],
>       )
>       return rows.map(toJob)
>     },
>
>     async salaryStats() {
>       reads++
>       const { rows } = await pool.query<{ seniority: Job["seniority"]; jobs: number; avg_min: number; avg_max: number }>(
>         `select seniority, count(*)::int as jobs,
>                 round(avg(salary_min))::int as avg_min, round(avg(salary_max))::int as avg_max
>          from jobs where status = 'open' group by seniority order by seniority`,
>       )
>       return rows.map((r) => ({ seniority: r.seniority, jobs: r.jobs, avgMin: r.avg_min, avgMax: r.avg_max }))
>     },
>
>     async updateJob(id, patch) {
>       // a write, so it doesn't count as a read
>       const { rows } = await pool.query<Row>(
>         `update jobs set title = coalesce($2, title),
>                          salary_min = coalesce($3, salary_min),
>                          salary_max = coalesce($4, salary_max)
>          where id = $1 returning ${COLUMNS}`,
>         [id, patch.title ?? null, patch.salaryMin ?? null, patch.salaryMax ?? null],
>       )
>       return rows[0] ? toJob(rows[0]) : null
>     },
>   }
> }
> ```

> [!example]- Full code: `apps/api/src/db/seed.ts`
> ```ts
> // Creates and fills the jobs table for this slice: `tsx src/db/seed.ts`.
> // The Drizzle slice owns real migrations; tags are stored lowercase, like normalised searches.
> import pg from "pg"
>
> export async function seed(pool: pg.Pool): Promise<void> {
>   await pool.query(`drop table if exists jobs`)
>   await pool.query(`create table jobs (
>     id int primary key, company_id int not null, title text not null, description text not null,
>     location text not null, remote boolean not null, seniority text not null,
>     salary_min int not null, salary_max int not null, currency text not null,
>     tags text[] not null, posted_at timestamptz not null, status text not null)`)
>   await pool.query(`insert into jobs values
>     (42, 1, 'Senior Frontend Engineer', 'React and TypeScript on the candidate app.', 'Berlin', true, 'senior', 70000, 90000, 'EUR', '{react,typescript}', '2026-11-20T09:00:00Z', 'open'),
>     (43, 1, 'Backend Engineer', 'Node and PostgreSQL behind the job board API.', 'Berlin', false, 'mid', 55000, 70000, 'EUR', '{node,postgresql}', '2026-11-21T09:00:00Z', 'open'),
>     (44, 2, 'Junior React Developer', 'Build forms with TanStack Form.', 'Lisbon', true, 'junior', 30000, 40000, 'EUR', '{react}', '2026-11-22T09:00:00Z', 'open'),
>     (45, 2, 'Lead Platform Engineer', 'Draft post, not public yet.', 'Lisbon', true, 'lead', 95000, 120000, 'EUR', '{go,kubernetes}', '2026-11-23T09:00:00Z', 'draft')`)
> }
>
> // Run directly: seed the database in DATABASE_URL.
> if (import.meta.url === `file://${process.argv[1]}`) {
>   const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL })
>   await seed(pool)
>   await pool.end()
>   console.log("seeded 4 jobs")
> }
> ```

> [!example]- Full code: `apps/api/src/cache/keys.ts`
> ```ts
> // Every cache key is built here, never glued together at call sites:
> // a rename or a version bump is one edit.
> import { createHash } from "node:crypto"
> import type { NormalSearch } from "../jobs/types.ts"
>
> const APP = "jb"    // namespace: can't clash with another app on the same server
> const SCHEMA = "v1" // bump when the cached shape changes: old entries are never read again
>
> export const jobKey = (id: number) => `${APP}:${SCHEMA}:job:${id}`             // "jb:v1:job:42"
> export const jobListVersionKey = `${APP}:${SCHEMA}:jobs:list-version`          // INCR on every job write
> export const salaryStatsKey = `${APP}:${SCHEMA}:jobs:stats:salary`
> export const lockKey = (key: string) => `${key}:lock`
>
> export function jobSearchKey(q: NormalSearch, listVersion: number): string {
>   // fixed field order (normalizeSearch builds it), hashed to a short, fixed-length, safe id
>   const digest = createHash("sha1").update(JSON.stringify(q)).digest("hex").slice(0, 16)
>   return `${APP}:${SCHEMA}:jobs:search:${listVersion}:${digest}`
> }
> ```

> [!example]- Full code: `apps/api/src/cache/ttl.ts`
> ```ts
> // All lifetimes in one place, so they're tuned together.
> // fresh: served as-is. stale: extra seconds an old copy may be served while ONE refresh runs.
> export type Ttl = { fresh: number; stale: number }
>
> export const CACHE_CONFIG = {
>   job: { fresh: 300, stale: 0 },          // 5 min; every write deletes it anyway
>   search: { fresh: 60, stale: 0 },        // 1 min: new jobs should show up in search fast
>   notFound: { fresh: 30, stale: 0 },      // shorter than job, so a newly opened job appears quickly
>   salaryStats: { fresh: 60, stale: 600 }, // expensive aggregate: a 10-min-old answer beats a slow one
>   lockMs: 5_000,                          // must outlive the slowest DB load
>   localMs: 10_000,                        // L1 lifetime: other processes can't clear their copies
>   localMaxChars: 20_000_000,              // L1 budget, counted in body characters
> } satisfies Record<string, Ttl | number>
>
> export type CacheConfig = typeof CACHE_CONFIG
>
> // ±10% so keys written together (a deploy, a flush) don't expire together.
> export function withJitter(seconds: number, spread = 0.1): number {
>   const delta = seconds * spread
>   return Math.max(1, Math.round(seconds - delta + Math.random() * 2 * delta)) // 300 → 270…330, never 0
> }
> ```

> [!example]- Full code: `apps/api/src/cache/entry.ts`
> ```ts
> // What every cache layer stores: the exact response bytes and their ETag,
> // computed ONCE when the entry is built, not on every request.
> import { createHash } from "node:crypto"
>
> export type Entry = { body: string; etag: string }
>
> export function toEntry(value: unknown): Entry {
>   const body = JSON.stringify(value)
>   // strong ETag: a hash of the exact bytes we send, so same bytes → same tag
>   const etag = `"${createHash("sha256").update(body).digest("base64url").slice(0, 27)}"`
>   return { body, etag }
> }
> ```

> [!example]- Full code: `apps/api/src/cache/redis.ts`
> ```ts
> import { createClient } from "redis"
>
> const createRedis = (url: string) => createClient({ url })
> export type Redis = ReturnType<typeof createRedis> // the client's exact type, inferred from how we create it
>
> export async function connectRedis(url: string): Promise<Redis> {
>   const client = createRedis(url)
>   client.on("error", (err) => console.error("redis error", err)) // without a listener, errors crash the process
>   await client.connect()
>   return client
> }
>
> // A cache server must evict when full. With the default `noeviction`, writes fail with OOM instead.
> export async function checkEvictionPolicy(redis: Redis): Promise<string | null> {
>   try {
>     const policy = (await redis.configGet("maxmemory-policy"))["maxmemory-policy"] ?? null
>     if (policy === "noeviction") console.warn("cache: maxmemory-policy is noeviction; use allkeys-lru for a cache")
>     return policy
>   } catch {
>     return null // managed services often block CONFIG: nothing to check, not an error
>   }
> }
> ```

> [!example]- Full code: `apps/api/src/cache/lock.ts`
> ```ts
> // A short Redis lock so only ONE process (across all of them) rebuilds a key.
> import { randomBytes } from "node:crypto"
> import type { Redis } from "./redis.ts"
>
> // Delete the lock only if it still holds OUR token: never release someone else's lock.
> const RELEASE = `if redis.call("get", KEYS[1]) == ARGV[1] then return redis.call("del", KEYS[1]) else return 0 end`
>
> export const LOST = Symbol("lost") // someone else holds the lock
>
> export async function withLock<T>(redis: Redis, lockKey: string, ttlMs: number, fn: () => Promise<T>): Promise<T | typeof LOST> {
>   const token = randomBytes(16).toString("hex") // unique per caller: proves ownership
>   const ok = await redis.set(lockKey, token, { condition: "NX", expiration: { type: "PX", value: ttlMs } })
>   if (ok === null) return LOST
>   try {
>     return await fn()
>   } finally {
>     await redis.eval(RELEASE, { keys: [lockKey], arguments: [token] }) // atomic check-and-delete
>   }
> }
> ```

## Run it

```bash
# a cache server that evicts instead of failing when full
docker run -d --name jb-valkey -p 6379:6379 valkey/valkey:9.2.1 \
  valkey-server --maxmemory 64mb --maxmemory-policy allkeys-lru

cd job-board/apps/api
npm i hono@4.13.23 @hono/node-server@2.1.11 redis@6.4.0 lru-cache@11.5.4 pg@8.23.1
npm i -D typescript@7.0.2 tsx@4.23.15 @types/node@26.6.11 @types/pg@8.23.1
# any empty PostgreSQL database: seed.ts creates the jobs table
export DATABASE_URL=postgres://postgres:postgres@localhost:5432/job_board REDIS_URL=redis://localhost:6379
npx tsx src/db/seed.ts      # "seeded 4 jobs"
npm run check               # tsc, no output means no errors
npm test                    # 9 tests
npm run dev                 # jobs API on http://localhost:3001
```
**You should see:** `cache eviction policy: allkeys-lru`, then `curl -i localhost:3001/jobs/42` returns `200` with an `etag`; repeat it with `-H 'If-None-Match: <that etag>'` and you get `304` with no body. Swap the image for `redis:8.12.0` with `redis-server` and the same flags: everything behaves the same.

## Mistakes we avoided

| Tempting shortcut | Where it would have bitten us | Chapter |
|---|---|---|
| Keys glued together in routes, raw search params in the key | one search, many keys; no single place to bump a version | 1 |
| Hono's `etag()` middleware on cached routes | handler, serialising and SHA-1 still run on every `304` | 2 |
| Caching the `Job` object instead of its bytes | `JSON.stringify` per hit, `Date` vs string shapes | 2 |
| Not caching "not found" | id-walking bots reach PostgreSQL on every request | 3 |
| Keeping the default `noeviction` | writes fail once Redis is full | 3 |
| Plain cache-aside on a hot key | 100 concurrent misses → 100 DB reads | 4 |
| `DEL lock` without a token check | a slow loader deletes another process's lock | 4 |
| A plain TTL on an expensive aggregate | one admin waits for the full query each minute | 5 |
| A `Map` as the in-process cache | unbounded memory, never cleared in other processes | 6 |
| Letting `lru.delete()` abort in-flight reads | `500` for every reader during an edit | 6 |
| Overwriting the cache on write | out-of-order writers leave the older row cached | 7 |
| Hunting for search pages to delete | key scans; still misses some | 7 |
| No `Cache-Control` on 404s and APIs | heuristic caching picks a lifetime for you | 8 |
| `redis.destroy()` on shutdown | in-flight commands rejected | 9 |

## What we'd do next

- **Cross-process L1 invalidation:** publish "job 42 changed" on Redis pub/sub so every process drops its L1 copy (FusionCache's backplane idea), or use server-assisted client-side caching. See [[Caching In-Memory LRU vs Redis]]; not built or tested here.
- **Close the stale-set race:** store `updatedAt` in each entry and refuse to overwrite a newer one (see the note in [[Caching TTL and Invalidation]]).
- **Measure it:** hit rate from `INFO stats` and per-layer latency as metrics, with [[_OpenTelemetry|OpenTelemetry]].
- **The real stack:** swap the stand-ins for `packages/db` ([[_Drizzle ORM|Drizzle ORM]]) and a Zod schema for the `PATCH` body ([[_Zod|Zod]]), and put a CDN in front with a purge on write ([[Caching CDNs and Shared Caches]]).

## Check yourself

> [!question]- Why does every layer store `{ body, etag }` instead of the `Job`?
> The bytes and their hash are computed once, when the entry is built. A hit, or a `304`, then costs no `JSON.stringify` and no hashing, and every process returns the same ETag for the same entry.

> [!question]- L1 already coalesces concurrent misses. Why keep the Redis lock?
> Coalescing works inside one process only. With 4 processes, the run without the lock gave 4 DB reads; the lock makes them 1.

> [!question]- An employer edits job 42. Which copies are cleared at once, and which can be stale, for how long?
> Redis's `job:42` (deleted) and every search page (the list version changed) are fresh everywhere at once, and so is the L1 copy in the process that took the write. Other processes' L1 can be stale for up to 10 s, the salary stats for up to fresh + stale (11 min), and CDN copies for up to `s-maxage` + `stale-while-revalidate` (6 min), or a day while the API is down (`stale-if-error`).

> [!ai] Verified (2026-11-29, Node 24.22.3, TypeScript 7.0.2, hono 4.13.23, @hono/node-server 2.1.11, redis (node-redis) 6.4.0, lru-cache 11.5.4, pg 8.23.1, tsx 4.23.15, Valkey 9.2.1 and Redis 8.12.0 in Docker with `--maxmemory 64mb --maxmemory-policy allkeys-lru`, PostgreSQL 19.0)
> - `npm run check` (`tsc --noEmit`, `strict: true`) passes with no errors on every file above. The full-code callouts are the exact files that were checked and run.
> - `npm test`: all **9** `node:test` tests pass against Valkey and against Redis, 3 runs each. They cover every "Now we have" number: 1 DB read for a repeat read, negative entries and their TTL, `304`/weak match/new ETag after an edit, normalised search keys and the list-version bump, 4 × 25 concurrent → 1 DB read, the in-flight-edit `200` (it was `500` before the retry), cross-instance L1 staleness healing after the L1 TTL, stale stats served in ~1 ms with exactly one refresh, and `allkeys-lru`.
> - A scratch script also got `304` (empty body, same `Cache-Control`) for the search and salary-stats routes with their own ETags.
> - "First idea" numbers come from a separate scratch script: naive cache-aside 100 concurrent → 100 DB reads; L1 coalescing without the lock, 4 × 25 → 4; `hono/etag` ran the handler 2 times for a `200` + `304`. `ignoreFetchAbort` storing the old value after a delete was a scratch `lru-cache` test.
> - Two real `tsx src/index.ts` processes on one Valkey: the header table in Chapter 8, the cross-process `304`, and process 2's old title healing after 10.5 s. `npm run dev` started and served `200`; `SIGINT` exited with code 0. `checkEvictionPolicy` printed the warning after `CONFIG SET maxmemory-policy noeviction`.
> - **Not verified:** the "processes" in the stampede test are separate app instances (own Redis connection, own L1) inside one Node process, not separate OS processes. No CDN or browser was put in front of this API (the CDN behaviour is from the RFCs; [[Caching CDNs and Shared Caches]] tested it with Varnish). The `docker run` and `npm i` lines in "Run it" use the same images, flags and versions as the test setup, but the test containers had other names and ports.

## Related

[[_Caching|Caching]] · [[Caching Patterns]] · [[Caching Keys]] · [[Caching TTL and Invalidation]] · [[Caching Stampede Protection]] · [[Caching In-Memory LRU vs Redis]] · [[Caching HTTP Cache-Control]] · [[Caching HTTP Validation with ETag]] · [[Caching CDNs and Shared Caches]] · [[_Job Board|Job Board]] · [[_Hono|Hono]] · [[_Node Backend|Node Backend]] · [[_PostgreSQL|PostgreSQL]]

Tools here with no topic yet: Redis/Valkey and node-redis *(no topic yet)*, `lru-cache` *(no topic yet)*.

[^1]: [[src 2026-11-29 caching docs]]: Redis cache-aside use case and its node-redis guide (key per entity with a TTL, delete the key on update, "not found" sentinels shorter than positive entries, prefix keys with the app name, TTL as the staleness bound)
[^2]: [[src 2026-11-29 caching docs]]: Redis Keys and values (no namespaces, very long keys)
[^3]: [[src 2026-11-29 caching docs]]: lru-cache 11.5.4 README (bounds, never stores undefined) and `fetch()` type docs (coalescing)
[^4]: [[src 2026-11-29 caching capstone docs]]: Hono ETag middleware (retained 304 headers, SHA-1 digest of the response body)
[^5]: [[src 2026-11-29 caching docs]]: RFC 9110 §8.8.1 (strong validators), §13.1.2 (weak comparison for If-None-Match), §15.4.5 (304 headers, no content)
[^6]: [[src 2026-11-29 caching docs]]: Redis Key eviction (`noeviction`, `allkeys-lru` as the default pick)
[^7]: [[src 2026-11-29 caching docs]]: Redis cache-aside use case (Why the problem is hard)
[^8]: [[src 2026-11-29 caching docs]]: Redis cache-aside node-redis guide (Stampede protection with a Lua lock, lock TTL longer than the worst-case read)
[^9]: [[src 2026-11-29 caching docs]]: Redis FusionCache page (protection is per node; the locker is an optimisation, keep the factory safe to run more than once)
[^10]: [[src 2026-11-29 caching docs]]: RFC 5861 §1, §3.1 (stale-while-revalidate, the total staleness you must tolerate), §4 (stale-if-error)
[^11]: [[src 2026-11-29 caching capstone docs]]: lru-cache 11.5.4 `fetch()` type docs (abort on delete, `context`) and README (`maxSize` needs positive integer sizes)
[^12]: [[src 2026-11-29 caching docs]]: MDN HTTP caching (heuristic caching, `no-cache`) and MDN Cache-Control reference (`private`, `s-maxage`)
[^13]: [[src 2026-11-29 caching capstone docs]]: Hono Context, Request (`queries()`), Routing (Regexp), Testing guide (`app.request`), Node.js guide (`serve()`)
[^14]: [[src 2026-11-29 caching docs]]: RFC 9111 §4.4
[^15]: [[src 2026-11-29 caching capstone docs]]: node-redis README and `@redis/client` 6.4.0 types (`close()` waits, `destroy()` rejects)

> [!lesson-nav] Caching · 11 of 11
> [[Caching Scenario - Salary Insights Under a Staleness Budget|← Previous]] · [[_Caching|Topic map]] · [[_Elasticsearch|Next → Elasticsearch]]
