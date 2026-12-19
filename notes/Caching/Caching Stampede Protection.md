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
aliases: [cache stampede, dogpile, thundering herd, request coalescing, single-flight, cache lock, TTL jitter, stale-while-revalidate in app]
tags: [caching, redis, valkey, concurrency]
---

# Caching Stampede Protection

> [!abstract] In one breath
> A **stampede** (or dogpile) is when a hot key expires and every concurrent request misses at once, so the database gets hit N times for the same row.
> Four tools fix it: **coalesce** requests in a process, **lock** across processes, **jitter** TTLs so keys don't expire together, and **serve stale while refreshing** so nobody waits.

## The story

Job 42's cache entry expires at 09:00:00. In that same second 100 requests arrive. Each sees a miss, each queries PostgreSQL, each writes the same row back to Redis.
The cache was supposed to protect the database, and at the worst moment it does the opposite. Redis's docs describe it the same way: a stampede "amplifies the exact load spike caching was supposed to prevent."[^1]

## The picture

```mermaid
sequenceDiagram
  participant A as Request A
  participant B as Requests B…Z
  participant R as Redis
  participant DB as PostgreSQL
  A->>R: GET job:42 → miss
  B->>R: GET job:42 → miss
  A->>R: SET job:42:lock token NX PX 5000 → OK
  B->>R: SET job:42:lock … NX → nil (lost)
  A->>DB: SELECT job 42 (only once)
  B->>R: poll GET job:42 every 50 ms
  A->>R: SET job:42 json EX 300
  A->>R: release lock if token matches
  R-->>B: hit
```
*One winner loads; everyone else waits briefly for its result instead of going to the DB.*[^2]

## How it works

### 1. Request coalescing (single-flight) inside one process
If a load for this key is already running, wait for **that** promise instead of starting another.
It costs nothing and needs no Redis, but it only protects one process: FusionCache's test with four nodes still saw four DB reads.[^3]

**In the job board** (`apps/api/src/cache/single-flight.ts`)
```ts
const inFlight = new Map<string, Promise<unknown>>()

export function singleFlight<T>(key: string, load: () => Promise<T>): Promise<T> {
  const running = inFlight.get(key)
  if (running) return running as Promise<T>             // already loading: share it
  const p = load().finally(() => inFlight.delete(key))  // clean up on success AND failure
  inFlight.set(key, p)
  return p
}
```
`lru-cache`'s `fetch()` does this for you: concurrent fetches for one key "will all be coalesced into a single call to fetchMethod."[^4] CDNs do it for HTTP too ("request collapse"), see [[Caching CDNs and Shared Caches]].

### 2. A short lock across processes
`SET lockKey token NX PX 5000` succeeds for exactly one caller. Release it with a script that deletes the key **only if it still holds your token**, so you never delete a lock someone else took after yours expired.[^2][^5]

**In the job board** (`apps/api/src/cache/lock.ts`)
```ts
const RELEASE = `if redis.call("get", KEYS[1]) == ARGV[1] then return redis.call("del", KEYS[1]) else return 0 end`

export async function withLock<T>(lockKey: string, ttlMs: number, fn: () => Promise<T>) {
  const token = randomBytes(16).toString("hex")       // unique per caller: proves ownership
  const ok = await redis.set(lockKey, token, { condition: "NX", expiration: { type: "PX", value: ttlMs } })
  if (ok === null) return undefined                   // someone else is loading
  try { return await fn() }
  finally { await redis.eval(RELEASE, { keys: [lockKey], arguments: [token] }) }   // atomic check-and-delete
}
```

> [!tip] No Lua needed on new servers
> `DELEX key IFEQ token` does the same check-and-delete in one command on Redis 8.4+ and Valkey 9.2+. Valkey also has `DELIFEQ key token` (9.0+), which Redis 8.12 rejects as an unknown command.[^5] The Lua script works everywhere, so the code above uses it.

### 3. Put them together: get-or-load
Coalesce first (free), then lock (one Redis round trip), then poll for the winner's result.

**In the job board** (`apps/api/src/cache/get-or-load.ts`)
```ts
export async function getOrLoad<T>(key: string, ttlSeconds: number, load: () => Promise<T>): Promise<T> {
  const hit = await redis.get(key)
  if (hit !== null) return JSON.parse(hit) as T

  return singleFlight(key, async () => {                          // level 1: one loader per process
    const built = await withLock(lockKey(key), 5_000, async () => {   // level 2: one loader overall
      const value = await load()
      await redis.set(key, JSON.stringify(value), { expiration: { type: "EX", value: withJitter(ttlSeconds) } })
      return value
    })
    if (built !== undefined) return built
    for (let i = 0; i < 50; i++) {                                // lost: poll for up to ~2.5 s
      await sleep(50)
      const v = await redis.get(key)
      if (v !== null) return JSON.parse(v) as T
    }
    return load()                                                 // winner died or is slow: do it ourselves
  })
}
```

| Real run: cold key, job 42 (50 ms query) | DB reads |
|---|---|
| naive cache-aside, 100 concurrent requests | **100** |
| `getOrLoad`, 1 process × 100 requests | **1** |
| `getOrLoad`, 4 processes × 25 requests | **1** in total |

### 4. Jitter: don't let keys expire together
Keys written in the same second (a deploy, a cache flush, a batch import) expire in the same second too. Add a small random spread to every TTL.

```ts
// apps/api/src/cache/ttl.ts: ±10% so keys written together don't expire together
export function withJitter(seconds: number, spread = 0.1): number {
  const delta = seconds * spread
  return Math.round(seconds - delta + Math.random() * 2 * delta)   // 300 → somewhere in 270…330
}
```

> [!ai] Added context, not from a source
> Jitter isn't described in the fetched docs; it's standard practice. It prevents *many keys* expiring together, while locks and coalescing protect *one hot key*. You usually want both.

### 5. Serve stale while refreshing
Give each entry two lifetimes: a short **fresh** window and a longer **hard** TTL. When a request finds a stale-but-present entry, it answers with the old value immediately and one background refresh (behind the lock) replaces it.
This is HTTP's `stale-while-revalidate` idea from RFC 5861, done in your app.[^6] The Redis docs mention a cousin, "probabilistic early refresh", as a stampede fix.[^1]

**In the job board** (`apps/api/src/cache/swr.ts`): the admin salary statistics, an expensive aggregate
```ts
type Envelope<T> = { value: T; freshUntil: number }

export async function getSWR<T>(key: string, freshSeconds: number, staleSeconds: number, load: () => Promise<T>) {
  const raw = await redis.get(key)
  if (raw !== null) {
    const env = JSON.parse(raw) as Envelope<T>
    if (Date.now() > env.freshUntil) {
      // stale: answer now, refresh in the background; the lock keeps it to ONE refresher
      void withLock(lockKey(key), 5_000, () => refresh(key, freshSeconds, staleSeconds, load)).catch(() => {})
    }
    return env.value
  }
  return refresh(key, freshSeconds, staleSeconds, load)   // nothing at all: this caller waits
}
// refresh(): load, then SET key {value, freshUntil: now + fresh} EX fresh + stale
```
Real run (fresh 1 s, stale 10 s, 200 ms load): cold read 200 ms; the read after 1.1 s returned the **old** value in 1 ms and started a refresh; the next read returned the new value in 0 ms.

## Use it when / skip it when

| Tool | Use it when | Skip it when |
|---|---|---|
| single-flight | always, it's free | — |
| Redis lock | many processes and an expensive load | the load is cheap, so a few duplicates don't matter |
| jitter | many keys are written at once | keys are written at random times anyway |
| serve stale | a slightly old answer beats a slow one (stats, listings) | the answer must be current (an application's status) |

## Gotchas

> [!warning] The lock TTL must outlive the slowest load
> If the load takes longer than the lock TTL, the lock expires and a second loader starts. Redis: "The lock TTL needs to be longer than the worst-case primary read latency."[^2]

> [!warning] A cache lock is an optimisation, not a guarantee
> FusionCache: the locker avoids duplicate work, "not a lock to protect correctness. Keep your factory safe to run more than once."[^3] The polling fallback above also calls `load()` again by design. Never put a side effect (sending an email, charging a card) inside a cache loader.

## Check yourself

> [!question]- Single-flight is in place, yet 4 API processes still send 4 queries. Why, and what fixes it?
> Single-flight only shares promises inside one process. A Redis lock (`SET NX PX` + token) makes the processes coordinate.

> [!question]- Why does the lock release check the token instead of just calling `DEL`?
> If your lock expired and someone else took it, a plain `DEL` would delete *their* lock. The token proves it's still yours.

> [!question]- Jitter vs a lock: which problem does each solve?
> Jitter stops *many keys* from expiring in the same moment. A lock stops *many requests* from rebuilding *one* key.

> [!ai] Verified (2026-11-29, Valkey 9.2.1 and Redis 8.12.0, node-redis 6.4.0, lru-cache 11.5.4, PostgreSQL 19.0, Node 24.22.3, TypeScript 7.0.2)
> All files pass `tsc --strict`. The DB-read table and the stale-while-refresh timings are real `tsx` output (the 4-process run used `child_process.fork`, and gave 1 read on both servers). `DELEX lock IFEQ tok1` returned `1` on both servers; `DELIFEQ` returned `1` on Valkey and "ERR unknown command 'DELIFEQ'" on Redis.

## Related

[[Caching Patterns]] · [[Caching TTL and Invalidation]] · [[Caching In-Memory LRU vs Redis]] · [[Caching CDNs and Shared Caches]] · [[_Node Backend|Node Backend]]

[^1]: [[src 2026-11-29 caching docs]]: Redis cache-aside use case (Why the problem is hard, How Redis supports the solution)
[^2]: [[src 2026-11-29 caching docs]]: Redis cache-aside node-redis guide (Stampede protection with a Lua lock, Tune the single-flight lock TTL)
[^3]: [[src 2026-11-29 caching docs]]: Redis FusionCache page (Prevent cache stampedes)
[^4]: [[src 2026-11-29 caching docs]]: lru-cache 11.5.4 `fetch()` type docs
[^5]: [[src 2026-11-29 caching docs]]: Redis and Valkey `SET` (Patterns), Redis `DELEX`, Valkey `DELIFEQ` and `DELEX`
[^6]: [[src 2026-11-29 caching docs]]: RFC 5861 §3

> [!lesson-nav] Caching · 5 of 11
> [[Caching TTL and Invalidation|← Previous]] · [[_Caching|Topic map]] · [[Caching In-Memory LRU vs Redis|Next → In-Memory LRU vs Redis]]
