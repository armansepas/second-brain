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

# Drizzle Serverless Performance

> [!abstract] Fit the board into a connection budget
> At peak time the homepage loads teams and issues one count per team. The number of round trips grows with the number of teams. Move the count into one grouped statement.[^1]

## Pattern

Return a narrow projection with a left join and grouped count. Compare statement count, row volume and end-to-end latency against the original design. A serverless function may be reused or discarded between requests. Measure both cases.[^1]

```mermaid
flowchart TB
 A["Worker count"] --> B["Pool budget"] --> C["Database capacity"]
```
*Fit the board into a connection budget in the job board exercise.*[^1]

## Run the example

Use [[Drizzle PostgreSQL Setup]]. Save this as `src/36.ts` and run `npx tsx src/36.ts` from the project root. Start with the original three jobs.[^2]

```ts
import { db, pool } from './db.ts'
import { jobs, teams } from './schema.ts'
import { eq, count } from 'drizzle-orm'
try {
  // Fit the board into a connection budget.
  const summaries = await db.select({ team: teams.id, n: count(jobs.id) })
    .from(teams).leftJoin(jobs, eq(teams.id, jobs.teamId))
    .groupBy(teams.id).orderBy(teams.id)
  console.log(summaries) // One statement for both teams.
} finally { await pool.end() }
```

> [!ai] Verified
> ORM 0.45.4, Kit 0.31.11, TypeScript 7.1.2 and PostgreSQL 19.0. One statement returned Core 3 and Design 0 on the restored fixture. This was a local functional check, not a hosted latency benchmark.[^2]

## Transport

**Why might an HTTP driver fit a short read-only function?**

A request-oriented transport can avoid maintaining a long-lived session for one query. Check transaction support, connection reuse and runtime constraints. A multi-step interactive transaction needs an adapter that preserves its required semantics.[^1]

## Query count

#level/mid **Does Promise.all eliminate N plus one?**

No. It overlaps calls but keeps the same number of statements and can exhaust a small pool. Compare one aggregate, a batched ID lookup and bounded nested queries. Inspect row multiplication and payload size alongside query count.[^1]

## Capacity test

#level/senior **How would you separate cold start from database latency?**

Measure startup, connection acquisition, execution, transfer and decoding independently across cold and warm runs. Track tail latency and database sessions as concurrency rises. A per-instance pool cap multiplies across workers. Reserve capacity and consider a compatible pooler before increasing concurrency.[^1]

## Budget a deployment

#level/mid Plan for twelve workers with four sessions each and a rolling overlap that doubles workers. Reserve ten sessions for administration.

> [!example]- Compare your result
> The peak estimate is 106 sessions. Compare with the actual server limit, other workloads and any pooler. Limit concurrency if the total cannot fit.[^1]

## Check yourself

> [!question]- Why does this count include QA?
> The join counts every listing. Add the open test to ON to count only eligible listings.[^1]

> [!question]- Why might an HTTP driver fit a short read-only function?
> A request-oriented transport can avoid maintaining a long-lived session for one query.[^1]

## Related

[[PostgreSQL Explain Analyze and Buffers]] · [[_Drizzle ORM|Course map]] · [[Drizzle What Is New]]

[^1]: [[src 2026-12-20 drizzle production data#Drizzle Serverless Performance]] · [[PostgreSQL Explain Analyze and Buffers]] · [[src 2026-12-20 drizzle releases and lab]].
[^2]: [[src 2026-12-20 drizzle releases and lab]] · [[src 2026-12-20 drizzle production data]].

> [!lesson-nav] Drizzle ORM · 36 of 37
> [[Drizzle Caching and Replicas|← Previous]] · [[_Drizzle ORM|Topic map]] · [[Drizzle What Is New|Next → Drizzle What Is New]]
