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
aliases: [what is caching, why cache, cache hit, cache miss, hit rate]
tags: [caching, performance, backend]
---

# Caching Overview

> [!abstract] In one breath
> A cache keeps a **copy** of a slow answer close to where it's needed, so the next request skips the slow part.
> You trade a little **staleness** (the copy can be out of date) for a lot of speed and much less load on the source.

## The story

The job board's "Senior Frontend Engineer" post (job `42`) goes viral. Thousands of people open `GET /jobs/42` every minute.
Every request runs the same PostgreSQL query and gets the same row back. Database CPU climbs, the connection pool runs dry, and pages that have nothing to do with job 42 slow down too.
The answer barely changes (an employer edits a post maybe once a day), yet you compute it from scratch thousands of times. That waste is what a cache removes.

## The picture

```mermaid
flowchart LR
  B["Browser cache<br/>(private)"] --> C["CDN / reverse proxy<br/>(shared)"]
  C --> A["API process<br/>in-memory L1"]
  A --> R[("Redis / Valkey<br/>shared L2")]
  R --> P[("PostgreSQL<br/>source of truth")]
```
*A request stops at the first layer that has a usable copy. Each layer further left is faster and closer to the user, but harder for you to clear.*[^1][^2]

## The words you need

| Term | Plain meaning |
|---|---|
| **cache** | a store of copies that you're allowed to lose |
| **source of truth** (primary) | where the real data lives: here, PostgreSQL |
| **hit** / **miss** | the copy was there / it wasn't, so you went to the source |
| **hit rate** | hits ÷ (hits + misses). Redis reports it as `keyspace_hits / (keyspace_hits + keyspace_misses) * 100`[^3] |
| **TTL** (time to live) | how long a copy may be used before it expires |
| **fresh** / **stale** | still inside its lifetime / past it[^1] |
| **invalidation** | throwing a copy away because the source changed |
| **working set** | the slice of data that's actually requested often |

## How it works

### 1. Why it pays
A cache helps twice: the answer arrives faster because it's closer, and the source does less work because it never sees the request.[^1]
MDN lists what the origin skips on a reused HTTP response: parsing and routing, restoring the session, querying the DB, rendering.[^1]

### 2. Why it works at all
Real traffic is lopsided. A small share of keys gets most of the reads, which Redis and Valkey call a power-law (Pareto) pattern.[^3]
So a cache that holds only the hot working set can absorb most of the load.

### 3. What it costs
| Cost | What it means for job 42 |
|---|---|
| **staleness** | a just-edited salary can show the old value until the copy expires or is invalidated |
| **invalidation work** | every write path has to know which copies to drop: see [[Caching TTL and Invalidation]] |
| **stampedes** | when a hot copy expires, everyone misses at once: see [[Caching Stampede Protection]] |
| **memory** | the cache has a size limit and must evict: see [[Caching In-Memory LRU vs Redis]] |
| **leaks** | a personal page cached in a shared layer is shown to the wrong user: see [[Caching HTTP Cache-Control]] |

> [!tip] A cache is a copy, never the truth
> Redis's eviction docs put it plainly: cache entries are copies of persistently stored data, so it's usually safe to evict them.[^3] Design so that losing the whole cache makes the site slower, never wrong.

### 4. The two families in this topic
- **Application caches** (your code decides): Redis or Valkey shared by all API processes, plus an in-memory map per process. Covered in [[Caching Patterns]] to [[Caching In-Memory LRU vs Redis]].
- **HTTP caches** (headers decide): the browser, proxies and CDNs, all driven by `Cache-Control` and `ETag` (RFC 9111). Covered in [[Caching HTTP Cache-Control]] to [[Caching CDNs and Shared Caches]].

## Use it when / skip it when

| Use it when | Skip it when |
|---|---|
| the same answer is read far more often than it changes (job details, search pages, salary stats) | every request is unique (a user's private draft) |
| computing it is slow or expensive (joins, aggregates, remote APIs) | the source is already fast enough and the extra layer only adds risk |
| a slightly old answer is acceptable for a known window | the answer must be exact right now (a payment balance) |

> [!ai] Added context, not from a source
> "Measure first" is the usual advice: check the slow query or the hot endpoint before adding a cache. A cache in front of an unindexed query hides the problem until the cache is cold. Indexes are covered in [[_PostgreSQL|PostgreSQL]].

## Check yourself

> [!question]- Why does a cache that holds only a small part of the data still help a lot?
> Because reads are lopsided: a small hot set gets most of the traffic, so holding just those keys absorbs most of the load.

> [!question]- What do you give up when you add a cache?
> Freshness: a copy can be stale until it expires or is invalidated. Plus the work of invalidating, protecting against stampedes, and bounding memory.

> [!ai] Verified (2026-11-29)
> Conceptual note with no code. The layer diagram and the terms match RFC 9111 §1, the MDN caching guide and the Redis/Valkey eviction docs.

## Related

[[_Caching|Caching]] · [[Caching Patterns]] · [[_Job Board|Job Board]] · [[_Web Platform|Web Platform]] · [[_Node Backend|Node Backend]]

[^1]: [[src 2026-11-29 caching docs]]: MDN HTTP caching (intro, Types of caches) and RFC 9111 §1, §4.2
[^2]: [[src 2026-11-29 caching docs]]: Redis cache-aside use case and FusionCache page (L1 memory + L2 Redis)
[^3]: [[src 2026-11-29 caching docs]]: Redis Key eviction (intro, rule of thumb, Using the INFO command) and Valkey Key eviction

> [!lesson-nav] Caching · 1 of 11
> [[_Caching|← Previous]] · [[_Caching|Topic map]] · [[Caching Patterns|Next → Patterns]]
