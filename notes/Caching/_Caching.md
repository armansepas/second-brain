---
type: map
status: draft
sources: ["[[src 2026-11-29 caching docs]]"]
created: 2026-11-29
updated: 2026-11-29
verified:
review_after: 2027-05-29
generated_by: "claude-opus-5-5 · high · Claude Code (T3 Code)"
aliases: [Caching, Caching map]
tags: [caching, http, redis, valkey, performance]
---

# Caching

> [!abstract] What this topic is
> Caching keeps copies of slow answers close to where they're needed: in the browser, a CDN, your process's memory, or Redis/Valkey. You trade a bounded amount of staleness for speed and much lower load.
> By the end you can cache the job board's API with cache-aside, design keys and TTLs, invalidate on writes, stop stampedes, and set the HTTP headers that let browsers and CDNs do the rest (RFC 9111, Redis 8.12, Valkey 9.2, as of 2026-11).

## The running example

**The job board's API (`apps/api`) under a viral job post.** Job 42 ("Senior Frontend Engineer") is shared everywhere, and thousands of requests a minute hit `GET /jobs/42`, job search, and the admin salary statistics, all backed by PostgreSQL.
Each note removes one source of load or one way of serving wrong data, until the database barely notices the traffic. Names follow [[_Job Board|Job Board]] (`Job`, `apps/api`, PostgreSQL).

## The journey

```mermaid
flowchart TB
  subgraph why["Why"]
    A["Caching Overview"]
  end
  subgraph app["Application cache"]
    B["Caching Patterns"] --> C["Caching Keys"] --> D["Caching TTL and Invalidation"] --> E["Caching Stampede Protection"] --> F["Caching In-Memory LRU vs Redis"]
  end
  subgraph http["HTTP cache"]
    G["Caching HTTP Cache-Control"] --> H["Caching HTTP Validation with ETag"] --> I["Caching CDNs and Shared Caches"]
  end
  A --> B
  F --> G
  class A,B,C,D,E,F,G,H,I internal-link
```
*Click a box to open that note. The application part and the HTTP part can be read in either order after the overview.*

## Reading order

| # | Note | You'll learn | The job board gets… |
|---|---|---|---|
| 1 | [[Caching Overview]] | what a cache is, hits and misses, what it costs | the decision to cache, and where |
| 2 | [[Caching Patterns]] | cache-aside, read-through, write-through, write-behind, prefetch | Redis in front of `GET /jobs/:id`, view counters |
| 3 | [[Caching Keys]] | key anatomy, normalising, hashing, what must be in the key | one key per search, however it's typed |
| 4 | [[Caching TTL and Invalidation]] | TTLs as a staleness bound, delete on write, versioned keys, the stale-set race | edits show up at once; search pages retire together |
| 5 | [[Caching Stampede Protection]] | single-flight, Redis locks, TTL jitter, serve-stale-while-refreshing | 100 concurrent misses → 1 DB read |
| 6 | [[Caching In-Memory LRU vs Redis]] | L1 vs L2, `lru-cache`, eviction policies, Redis vs Valkey | a 10-second in-process cache and a Redis that never runs out of memory |
| 7 | [[Caching HTTP Cache-Control]] | private vs shared, freshness, the four header recipes | the right header on every route |
| 8 | [[Caching HTTP Validation with ETag]] | ETag, `If-None-Match`, `304` | cheap revalidation for job JSON |
| 9 | [[Caching CDNs and Shared Caches]] | `s-maxage`, `stale-while-revalidate`, `stale-if-error`, request collapse, `Vary` | a CDN that absorbs the viral traffic |

## Practice

| Kind | Note | Trains |
|---|---|---|
| Scenario | [[Caching Scenario - Salary Insights Under a Staleness Budget]] | Spending a 15-minute staleness budget across layers: TTL-only freshness, key design with every input, stampede protection on cold and stale paths (single-flight, Redis lock, serve-stale, jitter), a Redis-down fallback, and Cache-Control/ETag for the CDN. Compared against an index, a materialized view, in-process caching, prefetch and CDN-only. |
| Capstone | [[Caching Capstone - Jobs API Cache Layer]] | Building the job board's jobs API cache layer end to end: L1 lru-cache plus Valkey/Redis cache-aside with negative entries, versioned search keys, invalidation on write, a stampede lock, serve-stale stats, and Cache-Control and ETag/304 per route |

## Related topics

- [[_Job Board|Job Board]]: the shared app every example caches a slice of
- [[_PostgreSQL|PostgreSQL]] and [[_Drizzle ORM|Drizzle ORM]]: the source of truth behind the cache
- [[_Node Backend|Node Backend]] and [[_Hono|Hono]]: where `apps/api` and its cache code live
- [[_Web Platform|Web Platform]]: HTTP itself
- [[_Next.js|Next.js]] and [[_TanStack Query|TanStack Query]]: frameworks with their own caching layers built on these ideas
- [[_OpenTelemetry|OpenTelemetry]]: measuring hit rates and cache latency in production
- Redis/Valkey, `lru-cache`, Varnish: *no topic yet*

## Not covered yet

Redis client-side caching in node-redis (`clientSideCache`) · Redlock (multi-server locks) · `CDN-Cache-Control` (RFC 9213) and vendor headers like `Surrogate-Control` · service worker Cache API · the Fetch standard's `cache` modes · `Last-Modified`/`If-Modified-Since` in code · database-level caches (PostgreSQL buffer cache, materialized views) · cache metrics and alerting · semantic caching for LLM responses

Source: [[src 2026-11-29 caching docs]]

> [!lesson-nav] Caching
> [[PostgreSQL Interview - Release and Upgrade Decisions|← Previous]] · [[index|All topics]] · [[Caching Overview|Next → Overview]]
