---
type: scenario
status: draft
sources: ["[[src 2026-11-29 caching docs]]"]
topics: ["[[_Caching|Caching]]"]
uses: ["[[_PostgreSQL|PostgreSQL]]", "Redis / Valkey (no topic yet)", "redis (node-redis) (no topic yet)", "lru-cache (no topic yet)"]
level: mid
created: 2026-11-29
updated: 2026-11-29
verified:
review_after: 2027-05-29
generated_by: "claude-opus-5-5 · high · Claude Code (T3 Code)"
levels: [mid, senior]
aliases: [salary widget scenario, staleness budget scenario, cache an expensive aggregate]
tags: [scenario, caching, redis, valkey, http]
---

# Caching Scenario - Salary Insights Under a Staleness Budget

> [!abstract] In one breath
> Every job page shows a "salary insights" widget computed by a slow aggregate query, and a traffic spike is hammering the database. The product allows the numbers to be **15 minutes old**. You spend that budget across Redis and the CDN, so that no request waits for the query and only **one** process ever recomputes a band.
> It trains: key design, TTL-only freshness, stampede protection (single-flight, lock, serve-stale), and HTTP caching for shared caches.

## The situation

> [!quote] The ask
> "Every job page shows a widget: 'Senior jobs in Berlin pay €71k–€76k, median €73.6k'. It's one aggregate over all open jobs and takes about 100 ms. Job 42 went viral, job pages get around 2,000 views a minute, and PostgreSQL is pegged, mostly by this widget.
> Product says the numbers can be up to 15 minutes old. How would you make the widget cheap without breaking that promise?"

- **What exists today:** the job board's `apps/api` on Node, 4 processes, PostgreSQL, and a Redis/Valkey already used for job detail (see [[Caching Patterns]]). The widget calls `GET /salary-insights?seniority=senior&location=Berlin&currency=EUR`.
- **What "done" means:**
  - after warm-up, no widget request waits for the query;
  - a band is recomputed **at most once** per refresh, however many processes and requests there are;
  - no number is ever shown older than 15 minutes in normal operation, and the widget says how old it is;
  - Redis going down doesn't take the job page down with it.
- **Constraints:** no schema migration this week, and the database is the thing that's on fire.

## Questions to ask first

| Question | Why it matters | We assume |
|---|---|---|
| How stale may the numbers be? | It's the budget every layer spends from | 15 minutes, from product |
| Is the widget the same for everyone? | Decides whether shared caches (CDN) may store it | Yes: no user data in it |
| Must a new job appear in the stats at once? | Decides between invalidating and TTL only | No: one job barely moves a median |
| What exactly does a band depend on? | Everything it depends on goes in the key | seniority, location, currency |
| What if Redis or the DB is down? | Decides the fallback | Older numbers or no widget; never a broken job page |

## The options

```mermaid
flowchart TD
  P["Slow salary aggregate<br/>on every job page view"] --> A["A · index the query"]
  P --> B["B · materialized view,<br/>refreshed every 5 min"]
  P --> C["C · in-process cache only"]
  P --> D["D · Redis cache-aside,<br/>one 15 min TTL"]
  P --> E["E · prefetch every band<br/>with a worker"]
  P --> F["F · CDN only:<br/>s-maxage + stale-while-revalidate"]
  P --> G["G · Redis serve-stale + lock + jitter,<br/>with F as the outer layer"]
  G --> W["✓ chosen"]
```
*Seven honest ways to make it cheap. A and B aren't caching in this topic's sense; they live in [[_PostgreSQL|PostgreSQL]].*

| Option | How it works (1 line) | Good at | Breaks when | Verdict |
|---|---|---|---|---|
| **A · Index** | A partial covering index on the band columns | No new moving parts. Measured: ~40–60 ms instead of ~80–110 ms | The cost still scales with traffic: 2,000 views a minute is still 2,000 queries | Do it anyway, but not enough alone |
| **B · Materialized view** | Precompute every band in PostgreSQL; a cron job runs `REFRESH … CONCURRENTLY` | Simple and consistent. Measured: the refresh took 0.44 s for all bands, and a lookup 0.3 ms | Needs a migration and a scheduler; every view still touches the struggling DB; DB down means widget down | ✗ close second (see below) |
| **C · In-process `lru-cache`** | Each process keeps its own copy | Fastest possible hit, no network | 4 processes load 4 times, and every deploy starts cold. Redis: an in-process cache "breaks across multiple stateless services"[^1] | ✗ (kept as the Redis-down fallback) |
| **D · Cache-aside, TTL 900** | The default pattern from [[Caching Patterns]] | Simple | Each expiry is a stampede: measured 100 concurrent misses → **100** queries. And it spends the whole budget in Redis, leaving nothing for the CDN | ✗ |
| **E · Prefetch** | A worker loads every band into Redis on a schedule | No cold misses ever[^2] | You must list every band up front; the long tail of cities gets computed whether anyone reads it or not | ✗ |
| **F · CDN only** | `s-maxage` plus `stale-while-revalidate` on the endpoint | Absorbs most traffic with zero app code | Each edge cache misses on its own, and a cold miss still runs the query. Request collapse only helps inside one cache[^3] | ✓ as the outer layer |
| **G · Redis serve-stale + lock + jitter** | A fresh window and a stale window in Redis; one refresher overall | No request waits after warm-up; one query per band per refresh across all processes | More code than D, and a lock that must be tuned | ✓ chosen, with F in front |

**Why G (+ F):**
- The database is the bottleneck, so the widget must stop touching it per request. Redis is already deployed, and G needs no migration.
- The budget is 15 minutes, so a copy that's a few minutes old is *correct by contract*. Serving it while one process refreshes is free speed.
- The widget is public, so a CDN may share it. That's the cheapest layer, but it can't protect the origin from cold misses alone.

> [!ai] Option B, the strong runner-up (from the PostgreSQL docs, not the caching source)
> A materialized view stores a query's result like a table, and "the data is not always current", which here is fine. `REFRESH MATERIALIZED VIEW CONCURRENTLY` refreshes it "without locking out concurrent selects", and needs a `UNIQUE` index on plain columns covering all rows. Checked against the PostgreSQL 19 docs on 2026-11-29 (<https://www.postgresql.org/docs/current/rules-materializedviews.html>, <https://www.postgresql.org/docs/current/sql-refreshmaterializedview.html>), and run on PostgreSQL 19.0 with the timings above.
> When B wins: there's no Redis, or the aggregate itself grows slow (say 5 s on a much bigger table). Then keep G and make its loader read from the view instead of the raw table. Both layers stack well.

## Thinking it through

1. **We notice** product accepts 15-minute-old numbers and one new job barely moves a median, **which means** writes don't need to touch this cache, **so** it's **TTL only**: no invalidation on job posts. [[Caching TTL and Invalidation]] lists exactly this case.[^4]
2. **We notice** every cache layer adds its own age, **which means** a 15-minute Redis TTL plus a 5-minute CDN lifetime breaks the promise, **so we** split the budget: Redis fresh 5 min (±10%) + stale 5 min, then the CDN `s-maxage=120` + `stale-while-revalidate=60`. Worst case: 330 + 300 + 180 = 810 s, under 900.
3. **We notice** HTTP ages count from when the **origin generated** the response, not when a cache received it[^5], **which means** the browser's `max-age=60` hides inside the CDN's 180 s, **so** the HTTP part of the budget is `max(max-age, s-maxage + stale-while-revalidate)`.
4. **If we used** plain cache-aside, **every expiry would be a stampede**: the real run sent 100 queries for 100 concurrent misses and took 3.3 s, because the pool queued them. **So** cold loads go through single-flight (one per process) and a Redis lock (one overall).[^6]
5. **Even with a lock**, the winner and its waiters still wait for the query, **so** each entry gets a fresh window and a longer hard TTL: stale entries are answered at once while one refresher runs. This is RFC 5861's `stale-while-revalidate` done in the app.[^7]
6. **We notice** the band depends on seniority, location **and** currency, **which means** a key without currency answers a USD question with the EUR band, **so** every input goes in the key, normalised once.[^8]
7. **We notice** the lock must outlive the slowest load[^9], **which means** an unbounded query could let a second loader in, **so** the pool gets `statement_timeout: 2000`, under the 5 s lock.
8. **We notice** a default node-redis client **queues** commands while it reconnects (the real run: still waiting after 3 s), **which means** a Redis outage would hang every job page, **so** the client fails fast and we fall back to a 30-second in-process `lru-cache`.
9. **We notice** "how old is this?" is a fair user question, **so** the payload carries `computedAt` and the widget can say "updated 4 min ago". It also changes the ETag on every refresh.

## The plan

```mermaid
flowchart LR
  S1["1 · key + budget"] --> S2["2 · the query,<br/>no caching"] --> S3["3 · getSWR:<br/>fresh / stale / cold"]
  S3 --> S4["4 · salary-insights:<br/>glue + Redis-down fallback"] --> S5["5 · HTTP headers<br/>for the CDN"]
```
*Decide the contract first (what's in a key, how old is OK), then the slow thing, then the layers from the inside out.*

**Where the code goes:**

```text
apps/api/src/
├─ cache/
│  ├─ redis.ts             # one client per process, fails fast when offline
│  ├─ keys.ts              # normalizeBand() + salaryBandKey(): the only place keys are built
│  ├─ budget.ts            # the 15-minute budget, split into numbers, plus withJitter()
│  ├─ single-flight.ts     # unchanged from Caching Stampede Protection
│  ├─ lock.ts              # unchanged from Caching Stampede Protection
│  └─ swr.ts               # getSWR(): fresh hit, stale + background refresh, cold load
├─ salary/
│  ├─ salary-query.ts      # the SQL aggregate; knows nothing about caching
│  └─ salary-insights.ts   # what routes call: key + budget + getSWR + fallback
├─ http/server.ts          # GET /salary-insights with Cache-Control and ETag
└─ db.ts                   # the pg pool, with statement_timeout
```

| File | Its job | Why it lives there |
|---|---|---|
| `cache/redis.ts` | The shared client, `disableOfflineQueue: true` | One connection setup for every cache file |
| `cache/keys.ts` | Normalise the band, build the key | Keys built in one place can't drift ([[Caching Keys]]) |
| `cache/budget.ts` | Fresh, stale, lock and HTTP numbers in one object | The budget is one decision, so it's one file; a test checks the sum |
| `cache/single-flight.ts` | Share one promise per key inside a process | Generic cache tool, reused by every cached feature |
| `cache/lock.ts` | `SET NX PX` + token-checked release | Same: generic, already tested |
| `cache/swr.ts` | The three paths of a read | Generic: works for any slow value, not only salaries |
| `salary/salary-query.ts` | Runs the aggregate | The DB layer stays testable without Redis |
| `salary/salary-insights.ts` | Feature entry point | The only file that knows salaries are cached, and how |
| `http/server.ts` | Headers, ETag, `304` | HTTP concerns stay at the edge of the app |
| `db.ts` | The pool | Timeouts are a property of the connection |

## Build it, step by step

### Step 1: the key and the budget · `cache/keys.ts`, `cache/budget.ts`

**Why this step:** what a band depends on and how old it may be are the two decisions everything else follows.

**Pattern:** a key names everything the answer depends on, and a budget is split across layers
```ts
const key = `${app}:${version}:${what}:${everyInput}`        // see Caching Keys
const worst = appFresh * 1.1 + appStale + Math.max(maxAge, sMaxAge + swr)   // must be ≤ the product's budget
```

**Here**
```ts
// keys.ts: " Berlin" + "eur" and "berlin" + "EUR" mean the same band, so they give the same key
export const salaryBandKey = (b: BandQuery) =>
  `${APP}:${SCHEMA}:salary-band:${b.seniority}:${encodeURIComponent(b.location)}:${b.currency}`

// budget.ts: one object, so the layers are tuned together
export const SALARY_CACHE = {
  freshSeconds: 300,    // Redis copy counts as fresh for 5 min (±10% jitter)
  staleSeconds: 300,    // then 5 more min where it is served while ONE process refreshes it
  lockMs: 5_000,        // must outlive the slowest load: the query is capped at 2 s (db.ts)
  http: { maxAge: 60, sMaxAge: 120, staleWhileRevalidate: 60, staleIfError: 600 },
} as const
```

```mermaid
flowchart LR
  Q["PostgreSQL computes<br/>the band"] --> F["Redis: fresh<br/>270–330 s"] --> S["Redis: stale, refresh running<br/>≤ 300 s"] --> C["CDN: s-maxage<br/>120 s"] --> W["CDN: stale-while-revalidate<br/>60 s"] --> T["worst case 810 s<br/>budget 900 s"]
```
*Ages add up across layers, because an HTTP cache counts age from when the origin generated the response.*[^5][^7]

**Check:** the test asserts `worstCaseAgeSeconds()` (810) ≤ 900, and that `normalizeBand({ seniority: "Senior", location: " Berlin ", currency: "eur" })` and `{ seniority: "senior", location: "berlin" }` both give `jb:v1:salary-band:senior:berlin:EUR`.

> [!example]- Full code: `apps/api/src/cache/keys.ts`
> ```ts
> // apps/api/src/cache/keys.ts: every cache key is built here, never glued together at call sites.
> const APP = "jb"
> const SCHEMA = "v1"   // bump when the cached JSON shape changes
>
> export const SENIORITIES = ["junior", "mid", "senior", "lead"] as const
> export type Seniority = (typeof SENIORITIES)[number]
>
> // Everything the salary band depends on, already normalised.
> export type BandQuery = { seniority: Seniority; location: string; currency: string }
>
> // " Berlin" + "eur" and "berlin" + "EUR" mean the same band, so they must give the same key.
> export function normalizeBand(raw: { seniority?: string | null; location?: string | null; currency?: string | null }): BandQuery | null {
>   const seniority = raw.seniority?.trim().toLowerCase()
>   const location = raw.location?.trim().toLowerCase()
>   const currency = (raw.currency?.trim() || "EUR").toUpperCase()
>   if (!SENIORITIES.includes(seniority as Seniority)) return null       // unknown values never reach the cache or the DB
>   if (!location || location.length > 80 || !/^[A-Z]{3}$/.test(currency)) return null
>   return { seniority: seniority as Seniority, location, currency }
> }
>
> // "jb:v1:salary-band:senior:berlin:EUR". encodeURIComponent keeps a ":" in a city name from shifting the parts.
> export const salaryBandKey = (b: BandQuery) =>
>   `${APP}:${SCHEMA}:salary-band:${b.seniority}:${encodeURIComponent(b.location)}:${b.currency}`
>
> export const lockKey = (key: string) => `${key}:lock`
> ```

> [!example]- Full code: `apps/api/src/cache/budget.ts`
> ```ts
> // apps/api/src/cache/budget.ts: the product's staleness budget, split across the cache layers.
> export const STALENESS_BUDGET_SECONDS = 15 * 60   // product: "numbers may be up to 15 minutes old"
>
> export const SALARY_CACHE = {
>   freshSeconds: 300,    // Redis copy counts as fresh for 5 min (±10% jitter)
>   staleSeconds: 300,    // then 5 more min where it is served while ONE process refreshes it
>   lockMs: 5_000,        // must outlive the slowest load: the query is capped at 2 s (db.ts)
>   http: { maxAge: 60, sMaxAge: 120, staleWhileRevalidate: 60, staleIfError: 600 },
> } as const
>
> export const salaryCacheControl = () => {
>   const h = SALARY_CACHE.http
>   return `max-age=${h.maxAge}, s-maxage=${h.sMaxAge}, stale-while-revalidate=${h.staleWhileRevalidate}, stale-if-error=${h.staleIfError}`
> }
>
> // Worst case in normal operation: the oldest Redis copy, then the longest a shared cache may hold the response.
> export function worstCaseAgeSeconds(): number {
>   const app = SALARY_CACHE.freshSeconds * 1.1 + SALARY_CACHE.staleSeconds      // jitter only stretches the fresh part
>   const http = Math.max(SALARY_CACHE.http.maxAge, SALARY_CACHE.http.sMaxAge + SALARY_CACHE.http.staleWhileRevalidate)
>   return app + http                                                            // 630 + 180 = 810 s = 13.5 min
> }
>
> export function withJitter(seconds: number, spread = 0.1): number {
>   const delta = seconds * spread
>   return Math.round(seconds - delta + Math.random() * 2 * delta)               // 300 → 270…330
> }
> ```

### Step 2: the query, with no caching in it · `salary/salary-query.ts`, `db.ts`

**Why this step:** the slow thing stays plain and testable. Caching wraps it; it never leaks into it.

```ts
// db.ts: a stuck query fails after 2 s, well inside the 5 s cache lock
export const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL, statement_timeout: 2_000 })   // trimmed

// salary-query.ts: p25 / median / p75 of the salary midpoint, for one band
`select count(*)::int as count,
        percentile_cont(array[0.25, 0.5, 0.75]) within group (order by (salary_min + salary_max) / 2.0) as p
   from jobs
  where status = 'open' and seniority = $1 and lower(location) = $2 and currency = $3
    and posted_at > now() - interval '180 days'`
```

**Check:** on 2 M seeded jobs, one call took 78–109 ms and returned `{ count: 49434, p25: 71082.5, median: 73607.5, p75: 76118.875 }` for senior / berlin / EUR.

> [!example]- Full code: `apps/api/src/salary/salary-query.ts` and `apps/api/src/db.ts`
> ```ts
> // apps/api/src/salary/salary-query.ts: the expensive aggregate. Knows SQL, knows nothing about caching.
> import { pool, dbStats } from "../db.ts"
> import type { BandQuery } from "../cache/keys.ts"
>
> export type SalaryBand = { count: number; p25: number | null; median: number | null; p75: number | null }
>
> export async function loadSalaryBand(b: BandQuery): Promise<SalaryBand> {
>   dbStats.reads++
>   const { rows } = await pool.query(
>     `select count(*)::int as count,
>             percentile_cont(array[0.25, 0.5, 0.75]) within group (order by (salary_min + salary_max) / 2.0) as p
>        from jobs
>       where status = 'open' and seniority = $1 and lower(location) = $2 and currency = $3
>         and posted_at > now() - interval '180 days'`,
>     [b.seniority, b.location, b.currency],
>   )
>   const p = rows[0].p as number[] | null                 // null when no job matches
>   return { count: rows[0].count, p25: p?.[0] ?? null, median: p?.[1] ?? null, p75: p?.[2] ?? null }
> }
> ```
>
> ```ts
> // apps/api/src/db.ts: the primary store (PostgreSQL). Stand-in for packages/db.
> import pg from "pg"
>
> export const pool = new pg.Pool({
>   connectionString: process.env.DATABASE_URL ?? "postgres://postgres:postgres@localhost:55432/caching_scenario",
>   statement_timeout: 2_000,   // a stuck query fails after 2 s, well inside the 5 s cache lock
> })
>
> export const dbStats = { reads: 0 }   // counts real DB reads, so tests can prove the cache works
> ```

### Step 3: the three paths of a read · `cache/swr.ts`

**Why this step:** this is where the stampede dies. A fresh hit returns. A stale hit returns **and** starts one refresh. A cold miss waits, but only one loader runs.

```mermaid
sequenceDiagram
  participant P as API process (any of 4)
  participant R as Redis / Valkey
  participant DB as PostgreSQL
  P->>R: GET jb:v1:salary-band:senior:berlin:EUR
  alt fresh (now ≤ freshUntil)
    R-->>P: envelope → answer
  else stale (inside the hard TTL)
    R-->>P: envelope → answer at once
    P->>R: SET …:lock token NX PX 5000
    R-->>P: OK (only one process wins)
    P->>DB: run the aggregate
    P->>R: SET key new envelope EX fresh+stale
  else cold (nothing stored)
    P->>R: SET …:lock token NX PX 5000
    alt won the lock
      P->>DB: run the aggregate
      P->>R: SET key envelope EX fresh+stale
    else lost
      P->>R: poll GET every 50 ms
    end
  end
```
*Only the cold path makes anyone wait, and it happens once per band, not once per expiry.*[^6][^7]

**Pattern** (from [[Caching Stampede Protection]])
```ts
type Envelope<T> = { value: T; computedAt: number; freshUntil: number }   // soft expiry INSIDE the hard TTL
if (now <= env.freshUntil) return env.value             // fresh
refreshInBackgroundUnderLock()                          // stale: one refresher…
return env.value                                        // …and nobody waits
```

**Here:** the lesson's `getSWR` let a cold key stampede; this one protects both paths
```ts
if (raw !== null) {
  const env = JSON.parse(raw) as Envelope<T>
  if (Date.now() <= env.freshUntil) return { value: env.value, computedAt: env.computedAt, state: "fresh" }
  // Stale but usable: answer now. One background refresh per process (singleFlight), one overall (lock).
  void singleFlight(`${key}:refresh`, () => withLock(lockKey(key), opts.lockMs, () => refresh(key, opts, load))).catch(() => {})
  return { value: env.value, computedAt: env.computedAt, state: "stale" }
}
// Cold (first ever, or past the hard TTL): someone must wait. Make sure it's only one loader.
return singleFlight(key, async () => {
  const built = await withLock(lockKey(key), opts.lockMs, () => refresh(key, opts, load))
  // …lost the lock: poll for the winner's result, else load ourselves
})
```
`refresh()` jitters the **fresh** window only (`withJitter(300)` → 270–330 s), so bands written together go stale at different times, and sets the hard TTL to fresh + stale.

**Check:** 100 concurrent cold requests → 1 query; 4 processes × 25 cold requests → 1 query in total; 50 concurrent stale reads answered in 0.8 ms, all with the old `computedAt`, and exactly 1 refresh query.

> [!example]- Full code: `apps/api/src/cache/swr.ts`
> ```ts
> // apps/api/src/cache/swr.ts: stale-while-revalidate in Redis, with stampede protection on BOTH paths.
> import { redis } from "./redis.ts"
> import { withLock } from "./lock.ts"
> import { lockKey } from "./keys.ts"
> import { singleFlight } from "./single-flight.ts"
> import { withJitter } from "./budget.ts"
>
> type Envelope<T> = { value: T; computedAt: number; freshUntil: number }
> export type SWRResult<T> = { value: T; computedAt: number; state: "fresh" | "stale" | "loaded" }
> export type SWROptions = { freshSeconds: number; staleSeconds: number; lockMs: number }
>
> const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))
>
> export async function getSWR<T>(key: string, opts: SWROptions, load: () => Promise<T>): Promise<SWRResult<T>> {
>   const raw = await redis.get(key)
>   if (raw !== null) {
>     const env = JSON.parse(raw) as Envelope<T>
>     if (Date.now() <= env.freshUntil) return { value: env.value, computedAt: env.computedAt, state: "fresh" }
>     // Stale but usable: answer now. One background refresh per process (singleFlight), one overall (lock).
>     void singleFlight(`${key}:refresh`, () => withLock(lockKey(key), opts.lockMs, () => refresh(key, opts, load))).catch(() => {})
>     return { value: env.value, computedAt: env.computedAt, state: "stale" }
>   }
>   // Cold (first ever, or past the hard TTL): someone must wait. Make sure it's only one loader.
>   return singleFlight(key, async () => {
>     const built = await withLock(lockKey(key), opts.lockMs, () => refresh(key, opts, load))
>     if (built) return { ...built, state: "loaded" as const }
>     for (let i = 0; i < opts.lockMs / 50; i++) {           // lost the lock: poll for the winner's result
>       await sleep(50)
>       const v = await redis.get(key)
>       if (v !== null) { const env = JSON.parse(v) as Envelope<T>; return { value: env.value, computedAt: env.computedAt, state: "loaded" as const } }
>     }
>     return { ...(await refresh(key, opts, load)), state: "loaded" as const }   // winner died: do it ourselves
>   })
> }
>
> async function refresh<T>(key: string, opts: SWROptions, load: () => Promise<T>) {
>   const value = await load()
>   const computedAt = Date.now()
>   const fresh = withJitter(opts.freshSeconds)                                   // keys written together refresh apart
>   const env: Envelope<T> = { value, computedAt, freshUntil: computedAt + fresh * 1000 }
>   await redis.set(key, JSON.stringify(env), { expiration: { type: "EX", value: fresh + opts.staleSeconds } })  // hard TTL
>   return { value, computedAt }
> }
> ```

> [!example]- Full code: `apps/api/src/cache/lock.ts` and `apps/api/src/cache/single-flight.ts` (as in the lesson)
> ```ts
> // apps/api/src/cache/lock.ts: a short Redis/Valkey lock so only ONE process rebuilds a key.
> import { randomBytes } from "node:crypto"
> import { redis } from "./redis.ts"
>
> // Delete the lock only if we still own it. Lua runs atomically on Redis and Valkey alike.
> const RELEASE = `if redis.call("get", KEYS[1]) == ARGV[1] then return redis.call("del", KEYS[1]) else return 0 end`
>
> export async function withLock<T>(lockKey: string, ttlMs: number, fn: () => Promise<T>): Promise<T | undefined> {
>   const token = randomBytes(16).toString("hex")             // unique per caller: proves ownership on release
>   const ok = await redis.set(lockKey, token, { condition: "NX", expiration: { type: "PX", value: ttlMs } })
>   if (ok === null) return undefined                         // someone else is loading
>   try {
>     return await fn()
>   } finally {
>     await redis.eval(RELEASE, { keys: [lockKey], arguments: [token] })
>   }
> }
> ```
>
> ```ts
> // apps/api/src/cache/single-flight.ts: in-process request coalescing.
> // Many callers asking for the same key at once share ONE in-flight promise.
> const inFlight = new Map<string, Promise<unknown>>()
>
> export function singleFlight<T>(key: string, load: () => Promise<T>): Promise<T> {
>   const running = inFlight.get(key)
>   if (running) return running as Promise<T>             // someone is already loading it: wait for theirs
>   const p = load().finally(() => inFlight.delete(key))  // clean up on success AND failure
>   inFlight.set(key, p)
>   return p
> }
> ```

### Step 4: the feature entry point and the Redis-down fallback · `salary/salary-insights.ts`, `cache/redis.ts`

**Why this step:** routes need one call that normalises, keys, caches and degrades. The fallback keeps an outage from becoming a stampede.

```ts
// redis.ts: while reconnecting, reject commands at once instead of queueing them
export const redis = createClient({ url: process.env.REDIS_URL, disableOfflineQueue: true })   // trimmed

// salary-insights.ts: one load per band per process every 30 s while Redis is unreachable
const fallback = new LRUCache<string, { band: SalaryBand; computedAt: number }, BandQuery>({
  max: 500,
  ttl: 30_000,
  fetchMethod: async (_key, _stale, { context }) => ({ band: await loadSalaryBand(context), computedAt: Date.now() }),
})
```
`lru-cache` coalesces concurrent `fetch()` calls for one key into a single `fetchMethod` call[^10], so even the fallback can't stampede.

> [!ai] Added context, not from the caching source: node-redis offline queue
> The installed `redis` 6.4.0 types say: "When `true`, commands are rejected when the client is reconnecting. When `false`, commands are queued for execution after reconnection." The default is the queueing one. Tested: with the server stopped, a default client's `GET` was still waiting after 3 s; with `disableOfflineQueue: true` it rejected with `ClientOfflineError` in 0 ms.

**Check:** with Valkey stopped, 2 × 50 concurrent requests all came back as `fallback`, with **1** query in total (first batch 72 ms, second 0.7 ms). After `docker start`, the client reconnected and the next request was served through Redis again.

> [!example]- Full code: `apps/api/src/salary/salary-insights.ts` and `apps/api/src/cache/redis.ts`
> ```ts
> // apps/api/src/salary/salary-insights.ts: what routes call. Glues key + budget + SWR + query together.
> import { LRUCache } from "lru-cache"
> import { normalizeBand, salaryBandKey, type BandQuery } from "../cache/keys.ts"
> import { SALARY_CACHE } from "../cache/budget.ts"
> import { getSWR } from "../cache/swr.ts"
> import { loadSalaryBand, type SalaryBand } from "./salary-query.ts"
>
> export type SalaryInsights = BandQuery & SalaryBand & { computedAt: string; cache: "fresh" | "stale" | "loaded" | "fallback" }
>
> // Used only while Redis is unreachable: one load per band per process every 30 s, not one per request.
> const fallback = new LRUCache<string, { band: SalaryBand; computedAt: number }, BandQuery>({
>   max: 500,
>   ttl: 30_000,
>   fetchMethod: async (_key, _stale, { context }) => ({ band: await loadSalaryBand(context), computedAt: Date.now() }),
> })
>
> export async function getSalaryInsights(raw: { seniority?: string | null; location?: string | null; currency?: string | null }): Promise<SalaryInsights | null> {
>   const band = normalizeBand(raw)                      // normalise ONCE; the key and the SQL use the same object
>   if (!band) return null
>   const key = salaryBandKey(band)
>   try {
>     const r = await getSWR(key, SALARY_CACHE, () => loadSalaryBand(band))
>     return { ...band, ...r.value, computedAt: new Date(r.computedAt).toISOString(), cache: r.state }
>   } catch {
>     const r = await fallback.fetch(key, { context: band })   // Redis down: degrade, don't stampede the DB
>     if (!r) throw new Error("salary band unavailable")
>     return { ...band, ...r.band, computedAt: new Date(r.computedAt).toISOString(), cache: "fallback" }
>   }
> }
> ```
>
> ```ts
> // apps/api/src/cache/redis.ts: one shared client for the whole API process.
> import { createClient } from "redis"
>
> export const redis = createClient({
>   url: process.env.REDIS_URL ?? "redis://localhost:56390",
>   disableOfflineQueue: true,   // while reconnecting, reject commands at once instead of queueing them
> })
> redis.on("error", () => {})    // without a listener, a lost connection crashes the process (log it in real code)
> ```

### Step 5: headers for browsers and the CDN · `http/server.ts`

**Why this step:** the cheapest request is the one that never reaches the API. The widget is public, so shared caches may keep it.[^11]

**Pattern:** from [[Caching HTTP Cache-Control]] and [[Caching CDNs and Shared Caches]]
```http
Cache-Control: max-age=<browser>, s-maxage=<CDN>, stale-while-revalidate=<grace>, stale-if-error=<outage grace>
ETag: "<hash of the exact bytes>"
```

**Here**
```http
Cache-Control: max-age=60, s-maxage=120, stale-while-revalidate=60, stale-if-error=600
ETag: "r70mU6H0rUfTOE-wRzUSYFkDD1c"
```
- `s-maxage` is for shared caches only; browsers ignore it.[^11]
- `stale-while-revalidate=60` sits inside the budget. `stale-if-error=600` deliberately does **not**: during an origin outage, older numbers beat a broken widget. Say that out loud to product.[^7]
- No `Vary`: everything the band depends on is already in the URL, which is part of every HTTP cache key.[^12]
- A `304` repeats `Cache-Control` and `ETag`, as RFC 9110 requires.[^13] Bad input gets `400` with `no-store`, so junk URLs don't fill the CDN.

**Check:** real responses: `200`, 160 bytes, the header above; the same request with `If-None-Match` → `304`, 0 bytes, same `Cache-Control`; `seniority=boss` → `400`, `no-store`.

> [!example]- Full code: `apps/api/src/http/server.ts`
> ```ts
> // apps/api/src/http/server.ts: the public widget endpoint (plain node:http so the headers stay visible).
> import { createServer, type IncomingMessage, type ServerResponse } from "node:http"
> import { createHash } from "node:crypto"
> import { getSalaryInsights } from "../salary/salary-insights.ts"
> import { salaryCacheControl } from "../cache/budget.ts"
>
> const etagOf = (body: string) => `"${createHash("sha256").update(body).digest("base64url").slice(0, 27)}"`
>
> function matches(ifNoneMatch: string | undefined, etag: string): boolean {
>   if (!ifNoneMatch) return false
>   if (ifNoneMatch.trim() === "*") return true
>   return ifNoneMatch.split(",").some((t) => t.trim().replace(/^W\//, "") === etag)
> }
>
> function sendCached(req: IncomingMessage, res: ServerResponse, body: string, cacheControl: string) {
>   const etag = etagOf(body)
>   res.setHeader("Cache-Control", cacheControl)     // set before the 304 branch: a 304 must repeat it
>   res.setHeader("ETag", etag)
>   if (matches(req.headers["if-none-match"], etag)) { res.statusCode = 304; return res.end() }
>   res.setHeader("Content-Type", "application/json")
>   res.end(body)
> }
>
> export const server = createServer(async (req, res) => {
>   const url = new URL(req.url ?? "/", "http://localhost")
>   if (req.method === "GET" && url.pathname === "/salary-insights") {
>     try {
>       const insights = await getSalaryInsights({
>         seniority: url.searchParams.get("seniority"),
>         location: url.searchParams.get("location"),
>         currency: url.searchParams.get("currency"),
>       })
>       if (!insights) { res.statusCode = 400; res.setHeader("Cache-Control", "no-store"); return res.end() }
>       const { cache, ...body } = insights            // the cache state is debug info, not part of the cached bytes
>       res.setHeader("X-Cache-State", cache)
>       return sendCached(req, res, JSON.stringify(body), salaryCacheControl())
>     } catch {
>       res.statusCode = 503                           // a CDN may now answer from stale-if-error instead
>       res.setHeader("Cache-Control", "no-store")
>       return res.end()
>     }
>   }
>   res.statusCode = 404
>   res.end()
> })
> ```

## Bad practices

| ✗ Don't | Why it hurts | ✓ Do instead |
|---|---|---|
| Leave an input out of the key (here: currency) | Real run: a USD request for senior Lisbon got the cached **EUR** band, 32,814 jobs, instead of the 16,470 USD jobs | Put every input in the key, built in `keys.ts` from one normalised object |
| Give Redis the whole 15-minute budget as one TTL | No room left for the CDN, so the promise breaks; and each expiry is a 100-query stampede | Split the budget across layers and test the sum |
| Recompute every band on each job post | Writes are frequent, so the cache would be rebuilt all day for numbers nobody asked to be instant | TTL only, as product allowed |
| Put the caching inside `salary-query.ts` or the route | The query can't be tested without Redis, and the next cached feature copies the code | Generic tools in `cache/`, one feature entry point in `salary/` |
| Keep the default offline queue | A Redis outage hangs every job page instead of failing fast | `disableOfflineQueue: true` plus a bounded fallback |

> [!warning]- The bad version, for contrast: one TTL, no lock, and currency missing from the key
> ```ts
> export async function getBandBadKey(b: BandQuery) {
>   const key = `bad:salary-band:${b.seniority}:${b.location}`   // ✗ the answer depends on currency too
>   const hit = await redis.get(key)
>   if (hit !== null) return JSON.parse(hit)                     // ✗ a USD request gets the EUR band
>   const band = await loadSalaryBand(b)                         // ✗ every concurrent miss runs the query
>   await redis.set(key, JSON.stringify(band), { expiration: { type: "EX", value: 600 } })
>   return band
> }
> ```

## Supporting tools used

| Tool | What it does here | Learn it |
|---|---|---|
| PostgreSQL | The source of truth, `percentile_cont` aggregate, the materialized view alternative | [[_PostgreSQL\|PostgreSQL]] |
| Redis / Valkey | The shared cache, the lock | *no topic yet*; see [[Caching In-Memory LRU vs Redis]] |
| `redis` (node-redis) | The client for both servers | *no topic yet* |
| `lru-cache` | The Redis-down fallback, with built-in coalescing | *no topic yet* |

## If they push further

> [!question]- "Can't you just cache the whole job page at the CDN?"
> Only if the page is public. Then yes, and the same budget arithmetic applies to it. But job pages often carry personal bits ("saved", "applied"), and those must be `private`[^11], so the public widget is better as its own cacheable request.

> [!question]- "Traffic grows 10×. What changes?"
> Almost nothing at the origin: query load depends on the number of bands and the refresh interval, not on traffic. The CDN takes more of the hits. If the aggregate itself gets slow, keep `getSWR` and point its loader at the materialized view (option B).

> [!question]- "Product now wants the numbers to update within a minute."
> The budget shrinks to 60 s, and the arithmetic forces short layers: e.g. Redis fresh 20 s + stale 20 s, CDN `s-maxage=10, stale-while-revalidate=5`. Query load grows about 15×. At that point the materialized view (one refresh for every band) may be cheaper than per-band refreshes.

> [!question]- "What would you test?"
> - The budget sum (a plain unit test).
> - Key normalisation, and that every input changes the key.
> - Stampedes: N concurrent cold calls → 1 query, across processes too.
> - Serve-stale: past `freshUntil`, the old value comes back at once and exactly one refresh runs.
> - Outage: stop Redis, check requests still answer and the DB load stays bounded.
>
> These are exactly the runs in the Verified callout.

## Say it in 30 seconds

> [!success] The answer, interview-ready
> The widget is public and may be 15 minutes old, so it's a pure TTL cache, no invalidation. I'd split that budget across layers: Redis keeps each band fresh for 5 minutes and serves it stale for 5 more while one process refreshes it behind a lock; the CDN gets `s-maxage=120, stale-while-revalidate=60`. Worst case 13.5 minutes.
> The key holds every input (seniority, location, currency), cold misses go through single-flight plus a Redis lock, and if Redis is down we fail fast to a small in-process cache.
> A materialized view would also work and I'd add one if the query got slow, but Redis was already there and needs no migration.

> [!ai] Verified (2026-11-29, Node 24.22.3, TypeScript 7.0.2, redis (node-redis) 6.4.0, lru-cache 11.5.4, pg 8.23.1, PostgreSQL 19.0, Valkey 9.2.1 and Redis 8.12.0 in Docker)
> - Every file above passes `tsc --strict` (`tsc --noEmit`).
> - One `tsx` test script ran end to end on **both** Valkey and Redis, against 2 M seeded jobs. Results, the same on both servers:
>   - query 78–109 ms; naive cache-aside, 100 concurrent cold → 100 queries in ~3.3 s; `getSalaryInsights`, 100 concurrent cold → 1 query in ~72 ms; a fresh hit 0.1–0.2 ms; hard TTL 574–627 s;
>   - 4 forked processes × 25 cold requests → 1 query in total;
>   - serve-stale (fresh 1 s, stale 5 s): 50 stale reads in 0.8 ms with the old `computedAt`, then 1 refresh query and a newer value;
>   - the missing-currency key returned the EUR band (32,814 jobs) for a USD request (16,470 jobs);
>   - HTTP `200` / `304` (0 bytes, same headers) / `400 no-store`;
>   - Redis stopped: 100 requests → `fallback`, 1 query; restarted: served through Redis again.
> - `psql`: the partial covering index brought the query to ~40–60 ms; the materialized view's `REFRESH … CONCURRENTLY` took 439 ms and a lookup 0.3 ms.
> - **Not tested here:** the CDN layer. The headers are real, but `s-maxage` and `stale-while-revalidate` behaviour through a shared cache was tested only in [[Caching CDNs and Shared Caches]] (Varnish), and CDNs differ.

## Related

[[_Caching|Caching]] · [[Caching Keys]] · [[Caching TTL and Invalidation]] · [[Caching Stampede Protection]] · [[Caching In-Memory LRU vs Redis]] · [[Caching HTTP Cache-Control]] · [[Caching CDNs and Shared Caches]] · [[Caching HTTP Validation with ETag]] · [[_PostgreSQL|PostgreSQL]] · [[_Job Board|Job Board]]

[^1]: [[src 2026-11-29 caching docs]]: Redis cache-aside use case (Why the problem is hard)
[^2]: [[src 2026-11-29 caching docs]]: Redis prefetch cache use case ("Cache-aside guarantees cold-start misses")
[^3]: [[src 2026-11-29 caching docs]]: RFC 9111 §4 (collapse requests) and MDN HTTP caching (Request collapse)
[^4]: [[src 2026-11-29 caching docs]]: Redis cache-aside node-redis guide ("The TTL is the upper bound on how long a stale value can be served")
[^5]: [[src 2026-11-29 caching docs]]: MDN Cache-Control reference ("`max-age` is not the elapsed time since the response was received…")
[^6]: [[src 2026-11-29 caching docs]]: Redis cache-aside use case (stampede) and node-redis guide (Stampede protection with a Lua lock)
[^7]: [[src 2026-11-29 caching docs]]: RFC 5861 §3, §3.1, §4
[^8]: [[src 2026-11-29 caching docs]]: Redis Keys and values (Content of keys) and node-redis guide (Namespace cache keys)
[^9]: [[src 2026-11-29 caching docs]]: Redis cache-aside node-redis guide ("The lock TTL needs to be longer than the worst-case primary read latency")
[^10]: [[src 2026-11-29 caching docs]]: lru-cache 11.5.4 `fetch()` type docs
[^11]: [[src 2026-11-29 caching docs]]: MDN Cache-Control reference (`s-maxage`, `private`)
[^12]: [[src 2026-11-29 caching docs]]: RFC 9111 §2 (cache key) and §4.1 (Vary)
[^13]: [[src 2026-11-29 caching docs]]: RFC 9110 §15.4.5

> [!lesson-nav] Caching · 10 of 11
> [[Caching CDNs and Shared Caches|← Previous]] · [[_Caching|Topic map]] · [[Caching Capstone - Jobs API Cache Layer|Next → Capstone - Jobs API Cache Layer]]
