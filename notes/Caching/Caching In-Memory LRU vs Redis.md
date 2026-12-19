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
aliases: [LRU cache, lru-cache, Redis vs in-memory cache, Valkey, eviction policy, maxmemory, L1 L2 cache, two-tier cache]
tags: [caching, redis, valkey, memory]
---

# Caching In-Memory LRU vs Redis

> [!abstract] In one breath
> An **in-memory LRU** lives inside one process: nanoseconds away, free, but every process has its own copy that nobody else can clear. **Redis/Valkey** is one shared copy over the network: a little slower, but all processes see the same data and one `DEL` clears it.
> Both have to throw things away when full. LRU ("least recently used") evicts what hasn't been touched for longest. Many apps use both: a tiny, short-lived L1 in memory in front of Redis as L2.

## The story

The job board's API runs as 4 processes. You first cache job 42 in a `Map` inside each one: blazing fast.
Then an employer edits the job. Your write handler clears the `Map` in the process that handled the edit. The other three keep serving the old title.
Redis describes exactly this: an in-process cache "breaks across multiple stateless services: each instance warms independently, duplicates memory, and cannot be invalidated consistently."[^1]

## The picture

```mermaid
flowchart LR
  subgraph P1["API process 1"]
    L1a["L1: lru-cache<br/>max 1000, ttl 10 s"]
  end
  subgraph P2["API process 2"]
    L1b["L1: lru-cache<br/>max 1000, ttl 10 s"]
  end
  L1a -->|miss| R[("L2: Redis / Valkey<br/>shared, maxmemory + allkeys-lru")]
  L1b -->|miss| R
  R -->|miss| DB[("PostgreSQL")]
```
*L1 absorbs repeat reads inside a process; L2 is the one copy every process agrees on. L1's short TTL bounds how long processes can disagree.*[^1][^2]

## Comparison

| | In-memory LRU (`lru-cache`) | Redis / Valkey |
|---|---|---|
| where | inside the Node process | a separate server |
| speed | a function call | a network round trip |
| shared by processes | no: one copy each | yes: one copy for all |
| invalidation | only in this process | one `DEL` for everyone |
| survives a deploy | no | yes (it's a separate server) |
| memory | your app's heap | its own `maxmemory` |
| best for | tiny, very hot, rarely changing data | anything shared, bigger, or invalidated |
[^1][^3]

## How it works

### 1. `lru-cache`: a bounded map that forgets the oldest
Give it a `max` (count), a `maxSize` (with a size function) or a `ttl`, because "At least one of 'max', 'ttl', or 'maxSize' is required, to prevent unsafe unbounded storage."[^3]

**Pattern:** touch `a`, add `d` to a full cache of 3, and `b` (now least recently used) is evicted.
```ts
const tiny = new LRUCache<string, number>({ max: 3 })
tiny.set("a", 1); tiny.set("b", 2); tiny.set("c", 3)
tiny.get("a")               // a is now most recently used
tiny.set("d", 4)            // full: evicts b
;[...tiny.keys()]           // ["d", "a", "c"]: most recent first
```

**In the job board** (`apps/api/src/cache/local.ts`: L1 in front of `getJob`, the Redis cache-aside from [[Caching Patterns]])
```ts
const MISSING = Object.freeze({ missing: true as const })   // lru-cache can't store null/undefined

const localJobs = new LRUCache<number, Job | typeof MISSING>({
  max: 1_000,              // keep the 1,000 most recently used jobs
  ttl: 10_000,             // 10 s: other processes can't clear this copy, so keep it short
  allowStale: true,        // while a refresh runs, return the old value instead of waiting
  fetchMethod: async (id) => (await getJob(id)) ?? MISSING,   // L1 miss → Redis → DB
})

export async function getJobLocal(id: number): Promise<Job | null> {
  const v = await localJobs.fetch(id)            // 100 concurrent calls → ONE fetchMethod call
  return v === undefined || v === MISSING ? null : (v as Job)
}
```
Real run: 100 concurrent `getJobLocal(44)` calls on a cold cache gave **1** DB read.

> [!warning] `lru-cache` is not a TTL cache
> Its README says so: "This is not primarily a TTL cache, and does not make strong TTL guarantees." Expired items aren't pruned in the background unless you turn on `ttlAutopurge`; they're dropped when next read.[^3] And it "never stores undefined values": `set(key, undefined)` is a delete.[^3]

### 2. Redis/Valkey under memory pressure
Set `maxmemory`, then pick what happens when it's reached with `maxmemory-policy`. On 64-bit systems `maxmemory 0` (no limit) is the default.[^2]

| Policy | Evicts | Use it when |
|---|---|---|
| `noeviction` (the default) | nothing: writes **fail** | Redis is a database, not a cache |
| `allkeys-lru` | least recently used, any key | the safe default for a cache: "a good pick if you are unsure"[^4] |
| `allkeys-lfu` | least frequently used | a stable set of popular keys |
| `volatile-lru` / `-lfu` / `-random` | only keys **with** a TTL | cache and persistent keys share one server (better: two servers)[^2] |
| `volatile-ttl` | the shortest remaining TTL first | your TTLs encode priority |
| `allkeys-random` | random | every key is read about equally |
| `allkeys-lrm` / `volatile-lrm` | least recently **modified** | Redis 8.6+ only; not in Valkey's list[^2][^4] |

The LRU is **approximated**: Redis/Valkey sample a few keys (`maxmemory-samples`, default 5) and evict the oldest of the sample. With 10 samples it is very close to true LRU.[^4] A TTL also costs memory per key, so `allkeys-lru` is the more memory-efficient choice.[^4]

> [!warning] A pure cache server must not keep the default policy
> With `maxmemory 3mb` and `noeviction`, writes failed after ~1,000–1,400 keys with "OOM command not allowed when used memory > 'maxmemory'." After `CONFIG SET maxmemory-policy allkeys-lru` the same 6,000 writes all succeeded, with ~4,600–4,900 keys evicted.

Check how well it's working with `INFO stats`: hit rate = `keyspace_hits / (keyspace_hits + keyspace_misses) * 100`.[^2]

### 3. Two tiers and cross-process invalidation
An L1 copy can't hear about a `DEL` in another process. Three ways out, from simplest:
1. **Short L1 TTL** (the job board's 10 s): processes disagree for at most that long.
2. **Broadcast invalidation:** FusionCache publishes "key X changed" on Redis pub/sub so every node drops its L1 copy.[^5]
3. **Server-assisted client-side caching:** with `CLIENT TRACKING ON`, Redis/Valkey remember which keys a client read and send it an invalidation message when one changes, expires or is evicted. "When clients receive invalidation messages, they are required to remove the corresponding keys."[^6]

### 4. Redis or Valkey?
Valkey "was forked from the open source Redis project right before the transition to their new source available licenses."[^7] For everything in this topic (`GET`/`SET … EX NX PX`, `EXPIRE`, hashes, Lua `EVAL`, eviction) both behaved identically, and the same `redis` npm client talked to both.
Differences hit in this topic (as of 2026-11, Redis 8.12 / Valkey 9.2): `DELIFEQ` is Valkey-only; `DELEX … IFEQ` works on both; the `lrm` eviction policies are Redis-only.[^2][^8]

> [!ai] Added context, not from a source
> Picking between them is mostly about licensing, hosting and which managed service your cloud offers, not about caching features. The licence details change over time, so check each project's current licence page rather than trusting a summary.

## Check yourself

> [!question]- Four API processes each cache job 42 in a `Map`. An edit arrives. What goes wrong?
> Only the process that handled the edit clears its copy. The other three keep serving the old title until their copies expire, and they never will unless there's a TTL.

> [!question]- Your Redis is only a cache and has `maxmemory` set. Which policy, and what happens with the default?
> `allkeys-lru`. With the default `noeviction`, writes start failing with an OOM error once memory is full.

> [!question]- Why does the job board's L1 have a 10-second TTL when Redis has 5 minutes?
> Nobody can clear L1 copies in other processes, so a short TTL is the only thing bounding how long they disagree.

> [!ai] Verified (2026-11-29, Valkey 9.2.1 and Redis 8.12.0 in Docker, node-redis 6.4.0, lru-cache 11.5.4, Node 24.22.3, TypeScript 7.0.2)
> `local.ts` passes `tsc --strict`. Real `tsx` output: the LRU `max: 3` example printed `["d", "a", "c"]`; 100 concurrent `getJobLocal(44)` → 1 DB read. Eviction test with `CONFIG SET maxmemory 3mb`: `noeviction` failed after 1,391 keys (Valkey) and 1,054 keys (Redis) with the OOM error; `allkeys-lru` then took 6,000 writes with `evicted_keys` 4,608 (Valkey) and 4,933 (Redis). Both servers report `maxmemory 0`, `noeviction` and `maxmemory-samples 5` by default. `CONFIG SET maxmemory-policy allkeys-lrm` returned `OK` on Redis and an "argument(s) must be one of …" error on Valkey.

## Related

[[Caching Overview]] · [[Caching Patterns]] · [[Caching Stampede Protection]] · [[Caching TTL and Invalidation]] · [[_Node Backend|Node Backend]]

Tools here with no topic yet: Redis/Valkey *(no topic yet)*, `lru-cache` *(no topic yet)*, FusionCache (.NET) *(no topic yet)*.

[^1]: [[src 2026-11-29 caching docs]]: Redis cache-aside use case (Why the problem is hard)
[^2]: [[src 2026-11-29 caching docs]]: Redis Key eviction (maxmemory, Eviction policies, Using the INFO command, LRM eviction)
[^3]: [[src 2026-11-29 caching docs]]: lru-cache 11.5.4 README (Usage, Storage Bounds Safety, Storing Undefined Values) and `fetch()` type docs
[^4]: [[src 2026-11-29 caching docs]]: Valkey Key eviction (Eviction policies, Approximated LRU algorithm, The LFU mode)
[^5]: [[src 2026-11-29 caching docs]]: Redis FusionCache page (Backplane messages)
[^6]: [[src 2026-11-29 caching docs]]: Redis Client-side caching reference (The Redis implementation of client-side caching)
[^7]: [[src 2026-11-29 caching docs]]: Valkey README
[^8]: [[src 2026-11-29 caching docs]]: Redis `DELEX`, Valkey `DELIFEQ` and `DELEX`

> [!lesson-nav] Caching · 6 of 11
> [[Caching Stampede Protection|← Previous]] · [[_Caching|Topic map]] · [[Caching HTTP Cache-Control|Next → HTTP Cache-Control]]
