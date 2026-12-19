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
aliases: [cache-aside, read-through, write-through, write-behind, write-back, prefetch cache, lazy loading]
tags: [caching, redis, valkey, patterns]
---

# Caching Patterns

> [!abstract] In one breath
> The patterns answer two questions: **who fills the cache on a read** (your code = cache-aside, the cache library = read-through) and **what a write does to it** (delete it, update it in the same step = write-through, or write the cache now and the DB later = write-behind).
> Cache-aside with delete-on-write is the default. The others solve specific problems and bring specific risks.

## The story

Job 42 is viral and you're adding Redis in front of PostgreSQL in `apps/api`. Two questions come up at once.
On a read: who checks the cache, and who goes to the DB on a miss? On a write, when an employer renames the job: do you delete the cached copy, overwrite it, or let the cache write to the DB for you?
Each answer is a named pattern with a different failure mode.

## The picture

```mermaid
flowchart TD
  Q{"Which path?"}
  Q -->|read| R{"Who loads on a miss?"}
  R -->|"your code"| CA["Cache-aside<br/>get → miss → DB → set"]
  R -->|"the cache library"| RT["Read-through<br/>cache.fetch(key) calls a loader"]
  R -->|"nobody: loaded ahead"| PF["Prefetch<br/>bulk load + sync worker"]
  Q -->|write| W{"What happens to the copy?"}
  W -->|"delete it"| INV["Cache-aside invalidation<br/>DB write → DEL"]
  W -->|"update it now"| WT["Write-through<br/>DB write + cache write together"]
  W -->|"cache first, DB later"| WB["Write-behind<br/>cache now, DB in batches"]
```
*Reads and writes are separate choices. The usual pair is cache-aside reads with delete-on-write.*[^1][^2]

## How it works

### 1. Cache-aside (lazy loading): the default
The application checks Redis first, falls back to the primary on a miss, and writes the result back with a TTL. On an update it writes the primary and **deletes** the key.[^1]

```mermaid
sequenceDiagram
  participant API as apps/api
  participant R as Redis
  participant DB as PostgreSQL
  API->>R: GET jb:v1:job:42
  R-->>API: nil (miss)
  API->>DB: SELECT … WHERE id = 42
  DB-->>API: row
  API->>R: SET jb:v1:job:42 json EX 300
  Note over API,R: next read is a hit until the TTL ends or a write deletes it
```
*The cache only ever holds what someone asked for, so memory stays bounded to the working set.*[^1]

**Pattern**
```ts
const hit = await cache.get(key)          // 1. try the copy
if (hit !== null) return decode(hit)
const value = await loadFromDb()          // 2. miss: ask the source of truth
await cache.set(key, encode(value), ttl)  // 3. keep a copy for next time
return value
```

**In the job board** (`apps/api/src/cache/job-cache.ts`: one file owns every job-related cache read and write, so invalidation can't be forgotten in a route)
```ts
const NOT_FOUND = "__nf__"   // sentinel: "we asked the DB, there is no such job"

export async function getJob(id: number): Promise<Job | null> {
  const key = jobKey(id)                                  // "jb:v1:job:42", see Caching Keys
  const cached = await redis.get(key)
  if (cached === NOT_FOUND) return null                   // negative hit: bots probing ids don't reach the DB
  if (cached !== null) return JSON.parse(cached) as Job
  const job = await findJob(id)                           // PostgreSQL
  await redis.set(key, job ? JSON.stringify(job) : NOT_FOUND, {
    expiration: { type: "EX", value: withJitter(job ? TTL.job : TTL.notFound) },  // 300 s or 30 s, ±10%
  })
  return job
}

export async function renameJob(id: number, title: string): Promise<void> {
  await updateJobTitle(id, title)   // 1. DB first: it is the truth
  await redis.del(jobKey(id))       // 2. delete, don't rewrite: the next read reloads the real row
  // (search pages that list job 42 need more: see Caching TTL and Invalidation)
}
```
Redis recommends exactly this: "delete the cache key rather than rewriting it", because cache-aside never assumes the cache holds the latest value.[^1] The not-found sentinel must have a **shorter** TTL than real entries, so a newly created job shows up quickly.[^1]

### 2. Read-through: the library loads for you
Same flow, but the loader is handed to the cache, and the cache calls it on a miss. `lru-cache` works this way: you pass a `fetchMethod`, then call `cache.fetch(key)`.[^3] The FusionCache page in the Redis docs shows the same shape (`GetOrSetAsync(key, factory)`), under a heading called "Read through the cache", while calling the pattern cache-aside.[^2]

> [!ai] Added context, not from a source
> The names blur in practice. Strictly, *read-through* means the cache layer owns the loading (often inside a caching product), and *cache-aside* means your code does. A "get-or-set" helper sits in between: your code still owns it, but call sites read like read-through. What matters is the behaviour, not the label.

The job board's version is the in-process L1 cache in [[Caching In-Memory LRU vs Redis]].

### 3. Write-through: update the copy in the same step
"Every write to the application writes both the cache and the primary in lock-step."[^4] Reads right after a write are hits with fresh data.

**In the job board** (`apps/api/src/cache/write-through.ts`)
```ts
export async function renameJobWriteThrough(id: number, title: string) {
  await updateJobTitle(id, title)            // DB first; if it throws, the cache is untouched
  const fresh = await findJob(id)            // re-read, so the cache holds exactly what the DB holds
  if (fresh) await redis.set(jobKey(id), JSON.stringify(fresh), { expiration: { type: "EX", value: TTL.job } })
  return fresh
}
```

> [!ai] Added context, not from a source
> Write-through costs an extra cache write on every update, even for rows nobody will read, and it still needs a TTL as a safety net. Two concurrent writers can also finish in the wrong order and leave the older row cached. Delete-on-write avoids both, which is why it's the default.

### 4. Write-behind (write-back): cache now, DB later
The cache takes the write and a worker writes it to the database **asynchronously, in small batches**. Redis's write-behind feature (still a preview) gives *at-least-once* delivery and keeps rejected records in a dead-letter queue.[^5]
It fits data where speed matters more than every single write: view counters, not salaries.

**In the job board** (`apps/api/src/cache/write-behind.ts`): count job views in Redis, flush to PostgreSQL every few seconds
```ts
export async function countView(jobId: number) {
  await redis.hIncrBy("jb:v1:job-views", String(jobId), 1)   // one in-memory increment, no DB round trip
}

export async function flushViews() {
  const batchKey = "jb:v1:job-views:flushing"
  try { await redis.rename("jb:v1:job-views", batchKey) } catch { return 0 }  // move the batch aside atomically
  const batch = await redis.hGetAll(batchKey)          // new views now land in a fresh hash
  for (const [jobId, n] of Object.entries(batch)) {
    await pool.query(`insert into job_views (job_id, views) values ($1, $2)
      on conflict (job_id) do update set views = job_views.views + excluded.views`, [Number(jobId), Number(n)])
  }
  await redis.del(batchKey)                            // only after the DB accepted every row
  return Object.keys(batch).length
}
```

> [!warning] Write-behind can lose writes
> Until the flush runs, the only copy lives in the cache. If Redis restarts without persistence, those views are gone. Never use it for data you can't afford to lose.

### 5. Prefetch: load everything before anyone asks
Cache-aside "guarantees cold-start misses". A prefetch cache bulk-loads the whole working set at startup and a sync worker keeps it current, so the read path never falls back to the DB.[^4]
It only works when the full set fits in memory. For the job board, think reference data such as the tag list or currency codes, not jobs.

## Comparison

| Pattern | Read miss | Write | Strength | Risk |
|---|---|---|---|---|
| **cache-aside** | your code loads + sets | DB, then `DEL` | simple; caches only what's used | first read after expiry is slow; stampedes |
| **read-through** | the cache's loader runs | (pair it with any write rule) | call sites stay tiny; easy to add coalescing | loader hidden inside config |
| **write-through** | rare: writes keep it warm | DB + cache together | reads after writes are fresh hits | extra writes; ordering races |
| **write-behind** | cache is the read path | cache now, DB later | very fast writes; batching | lost writes if the cache dies |
| **prefetch** | treated as an incident | sync worker updates it | ~100% hits | the whole set must fit; sync lag = wrong data |
[^1][^4][^5]

## Gotchas

> [!warning] A hit must return the same shape as a miss
> `pg` returns `updated_at` as a `Date`, and `JSON.stringify` turns it into a string. So the first call (miss) returned a `Date` and the second (hit) returned a `string`, and a deep-equal test failed. Fix: normalise rows to plain JSON in the DB layer (`updatedAt: row.updatedAt.toISOString()`) before they reach the cache.

> [!warning] Write the DB first, then touch the cache
> If you delete the key and then the DB write fails, nothing breaks. If you update the cache first and the DB write fails, the cache now holds data that never existed.

## Check yourself

> [!question]- An employer renames job 42. Under cache-aside, what do you do to the cached copy, and why not overwrite it?
> Delete it (`DEL jb:v1:job:42`). The next read loads the real row from the DB. Overwriting means trusting that your copy is the latest, which concurrent writers can break.

> [!question]- Why is write-behind fine for view counts but not for salary changes?
> Until the flush, the only copy is in the cache. Losing a few view counts is acceptable; losing an employer's edit isn't.

> [!question]- What's the trade-off between cache-aside and prefetch?
> Cache-aside holds only what's requested but always misses first. Prefetch never misses, but the whole set must fit in memory and stay in sync.

> [!ai] Verified (2026-11-29, Valkey 9.2.1 and Redis 8.12.0, node-redis 6.4.0, pg 8.23.1, PostgreSQL 19.0, Node 24.22.3, TypeScript 7.0.2)
> All the code passes `tsc --strict` and ran with `tsx` against both servers. Results: two reads of job 42 → 1 DB read; two reads of missing job 999 → 1 DB read, with `__nf__` stored at TTL ~30; after `renameJob` the key was gone and the next read returned the new title; write-through left the new title in Redis; 5 + 1 views flushed as `job_views` rows `{42: 5, 44: 1}`. The Date-vs-string gotcha is a real failure from the first test run.

## Related

[[Caching Overview]] · [[Caching Keys]] · [[Caching TTL and Invalidation]] · [[Caching Stampede Protection]] · [[_PostgreSQL|PostgreSQL]] · [[_Node Backend|Node Backend]]

Tools here with no topic yet: Redis/Valkey and the `redis` (node-redis) client *(no topic yet)*, `pg` *(no topic yet)*.

[^1]: [[src 2026-11-29 caching docs]]: Redis cache-aside use case, and its node-redis guide (How it works, Invalidation on write, Production usage)
[^2]: [[src 2026-11-29 caching docs]]: Redis FusionCache page (Cache data with the cache-aside pattern)
[^3]: [[src 2026-11-29 caching docs]]: lru-cache 11.5.4 README and `fetch()` type docs
[^4]: [[src 2026-11-29 caching docs]]: Redis prefetch cache use case
[^5]: [[src 2026-11-29 caching docs]]: Redis write-behind architecture (preview)

> [!lesson-nav] Caching · 2 of 11
> [[Caching Overview|← Previous]] · [[_Caching|Topic map]] · [[Caching Keys|Next → Keys]]
