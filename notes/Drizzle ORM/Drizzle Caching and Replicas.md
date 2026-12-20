---
type: concept
status: draft
sources: ["[[src 2026-12-20 drizzle production data]]", "[[src 2026-12-20 drizzle releases and lab]]"]
created: 2026-12-20
updated: 2026-12-20
verified:
review_after: 2027-06-20
generated_by: "gpt-6.3-astra · medium · Codex (T3 Code)"
levels: [junior, mid, senior]
aliases: []
tags: [drizzle, enriched]
---

# Drizzle Caching and Replicas

> [!abstract] Read your own edit
> A recruiter closes Web, refreshes and still sees it. The stale result could come from a cache or a lagging database replica. Test each layer separately.[^1]

## Pattern

Drizzle does not cache results automatically. Configure a cache adapter and choose explicit or global eligibility. Stable withReplicas routes eligible reads to a replica. Use $primary for a fresh primary read and bypass result caching where necessary.[^1]

```mermaid
flowchart TB
 A["Request"] --> B["Cache or database"] --> C["Freshness check"]
```
*Read your own edit in the job board exercise.*[^1]

## Run the example

Use [[Drizzle PostgreSQL Setup]]. Save this as `src/35.ts` and run `npx tsx src/35.ts` from the project root. Start with the original three jobs.[^2]

```ts
import { db, pool } from './db.ts'
import { jobs } from './schema.ts'
import { withReplicas } from 'drizzle-orm/pg-core'
try {
  // Read your own edit.
  let picks = 0
  const routed = withReplicas(db, [db], list => { picks++; return list[0] })
  await routed.select().from(jobs)
  await routed.$primary.select().from(jobs)
  console.log(picks) // One routing decision. Same physical database in the lab.
} finally { await pool.end() }
```

> [!ai] Verified
> ORM 0.45.4, Kit 0.31.11, TypeScript 7.1.2 and PostgreSQL 19.0. The selector ran once across two reads. Both handles intentionally used one database. No replica lag or remote cache was simulated.[^2]

## Cache control

**What does $withCache do after a cache adapter is configured?**

It opts a query into caching, or accepts false to bypass global caching. The configuration can include a lifetime, a tag and autoInvalidate. Use tenant, permission scope, filter and pagination in any custom key. Raw execute calls do not automatically participate.[^1]

## Invalidation

#level/mid **Why could cached rows survive a successful external update?**

The external writer may never notify the ORM cache. Invalidate after commit through the adapter or a coordinated event. Use a bounded expiry as a fallback. Turning off automatic invalidation transfers that responsibility to the application.[^1]

## Double staleness

#level/senior **How can invalidation still refill a stale value?**

A cache miss can read a lagging replica and store its old result again. Use a primary read or a freshness barrier for critical refills. Measure lag, key age and cache decisions separately. After upgrading verify the new routing default before comparing primary load.[^1]

## Draw a stale read

#level/mid A close commits at time zero. A replica catches up at two seconds. A cache refill reads that replica after one second and caches for ten seconds.

> [!example]- Compare your result
> The cached result can outlive replica lag by nine seconds. A critical read should bypass both stale layers.[^1]

## Check yourself

> [!question]- What changes in RC.6 routing?
> Reads default to primary. Choose $replica explicitly for a stale-tolerant read.[^1]

> [!question]- What does $withCache do after a cache adapter is configured?
> It opts a query into caching, or accepts false to bypass global caching.[^1]

## Related

[[PostgreSQL Standby Reads and WAIT]] · [[_Drizzle ORM|Course map]] · [[Drizzle What Is New]]

[^1]: [[src 2026-12-20 drizzle production data#Drizzle Caching and Replicas]] · [[PostgreSQL Standby Reads and WAIT]] · [[src 2026-12-20 drizzle releases and lab]].
[^2]: [[src 2026-12-20 drizzle releases and lab]] · [[src 2026-12-20 drizzle production data]].

> [!lesson-nav] Drizzle ORM · 35 of 37
> [[Drizzle Runtime Validation|← Previous]] · [[_Drizzle ORM|Topic map]] · [[Drizzle Serverless Performance|Next → Drizzle Serverless Performance]]
