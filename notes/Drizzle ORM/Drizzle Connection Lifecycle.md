---
type: concept
status: draft
sources: ["[[src 2026-12-20 drizzle connections]]", "[[src 2026-12-20 drizzle releases and lab]]"]
created: 2026-12-20
updated: 2026-12-20
verified:
review_after: 2027-06-20
generated_by: "gpt-6.3-astra · medium · Codex (T3 Code)"
levels: [junior, mid, senior]
aliases: []
tags: [drizzle, enriched]
---

# Drizzle Connection Lifecycle

> [!abstract] Return the last connection
> After four concurrent requests the fifth hangs. A pool lends a limited number of database sessions. A missed return can exhaust it even when every SQL statement is fast.[^1]

## Pattern

Use a shared pool for long-running workers. For a single statement let the pool acquire and release. For a manual session use try/finally and release exactly once. The CLI closes its whole pool only after the script finishes.[^1]

```mermaid
flowchart TB
 A["Request waits"] --> B["Checkout"] --> C["Query"] --> D["Release"]
```
*Return the last connection in the job board exercise.*[^1]

## Run the example

Use [[Drizzle PostgreSQL Setup]]. Save this as `src/3.ts` and run `npx tsx src/3.ts` from the project root. Start with the original three jobs.[^2]

```ts
import { pool } from './db.ts'
try {
  // Return the last connection.
  const client = await pool.connect()
  try {
    console.log((await client.query('select 1 as alive')).rows)
  } finally { client.release() } // Return this lease, keep the pool alive.
} finally { await pool.end() }
```

> [!ai] Verified
> ORM 0.45.4, Kit 0.31.11, TypeScript 7.1.2 and PostgreSQL 19.0. The leased connection returned alive = 1 and was released.[^2]

## Lease or shutdown

**What is the difference between release and end?**

Release gives one checkout back. End drains the pool for shutdown. Calling end in an HTTP request can break later requests that share that pool.[^1]

## Session affinity

#level/mid **Why can BEGIN and COMMIT on separate pool.query calls misbehave?**

Each call may borrow a different backend session. Use db.transaction and its tx handle or one explicitly checked-out client for the complete unit of work.[^1]

## Queue diagnosis

#level/senior **What distinguishes pool saturation from a slow select?**

Measure acquisition wait separately from execution time. Compare waitingCount, idleCount and totalCount with backend activity. An increasing queue with idle database sessions can signal leaked checkouts.[^1]

## Fleet budget

#level/senior **Would doubling max fix a surge across 40 workers?**

Four sessions per worker already allow 160 connections. Doubling permits 320. Reserve room for other services, deployment overlap and administration. Bound concurrency and measure queueing before growing a fleet-wide budget.[^1]

## Measure the queue

#level/mid Take a pool with max 4 and five simultaneous 100 ms checkouts. Predict when the fifth can start without a sixth arrival.

> [!example]- Compare your result
> Under ideal scheduling four start immediately and one waits about 100 ms. Measure from before checkout to lease acquisition separately from query duration.[^1]

## Check yourself

> [!question]- Which line belongs at worker shutdown?
> pool.end(). Releasing one client leaves the pool available.[^1]

> [!question]- What is the difference between release and end?
> Release gives one checkout back. End drains the pool for shutdown.[^1]

## Related

[[PostgreSQL Connection Pools and Session State]] · [[_Drizzle ORM|Course map]] · [[Drizzle What Is New]]

[^1]: [[src 2026-12-20 drizzle connections#Drizzle Connection Lifecycle]] · [[PostgreSQL Connection Pools and Session State]] · [[src 2026-12-20 drizzle releases and lab]].
[^2]: [[src 2026-12-20 drizzle releases and lab]] · [[src 2026-12-20 drizzle connections]].

> [!lesson-nav] Drizzle ORM · 3 of 37
> [[Drizzle PostgreSQL Setup|← Previous]] · [[_Drizzle ORM|Topic map]] · [[Drizzle Schema Declarations|Next → Drizzle Schema Declarations]]
