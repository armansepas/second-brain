---
type: concept
status: draft
sources: ["[[src 2026-12-20 drizzle query composition]]", "[[src 2026-12-20 drizzle releases and lab]]"]
created: 2026-12-20
updated: 2026-12-20
verified:
review_after: 2027-06-20
generated_by: "gpt-6.3-astra · medium · Codex (T3 Code)"
levels: [junior, mid, senior]
aliases: []
tags: [drizzle, enriched]
---

# Drizzle Prepared Queries

> [!abstract] Reuse a lookup shape
> A detail endpoint repeats the same lookup with a different ID each time. Keep the statement shape and pass the changing ID at execution.[^1]

## Pattern

Give sql.placeholder a name. Call prepare with a distinct statement name on the finished query. Pass the matching object to execute. Create the reusable statement outside the per-request path in a long-lived process.[^1]

## Run the example

Use [[Drizzle PostgreSQL Setup]]. Save this as `src/26.ts` and run `npx tsx src/26.ts` from the project root. Start with the original three jobs.[^2]

```ts
import { db, pool } from './db.ts'
import { jobs } from './schema.ts'
import { sql, eq } from 'drizzle-orm'
try {
  // Reuse a lookup shape.
  const lookup = db.select().from(jobs)
    .where(eq(jobs.id, sql.placeholder('id'))).prepare('job_by_id')
  console.log(await lookup.execute({ id: 3 }))
} finally { await pool.end() }
```

> [!ai] Verified
> ORM 0.45.4, Kit 0.31.11, TypeScript 7.1.2 and PostgreSQL 19.0. The prepared job_by_id lookup returned Web. This verifies the result, not a performance improvement.[^2]

## Names

**How do job_by_id and id differ in the prepared example?**

job_by_id identifies the statement. id is the input key for the changing parameter. Missing placeholder values prevent correct execution. Keep a statement name unique per SQL shape on a session.[^1]

## Pool behavior

#level/mid **Does one preparation warm every connection in a pool?**

No. Named server-side statements are tied to backend sessions. Connection churn and transaction poolers can change reuse. Check the pooler’s prepared statement support and driver mode before depending on session state.[^1]

## Measurement

#level/senior **Can a prepared lookup be slower for a very common tenant?**

Yes. A generic plan may be poor for skewed values compared with a value-specific plan. Compare rare and common values, pool waits, planning and execution separately. Preparing a query cannot replace a missing index or reduce a huge result.[^1]

## Compare plans

#level/mid Pick a rare ID and a common tenant predicate. Compare actual rows, estimated rows and buffer reads before changing preparation policy.

> [!example]- Compare your result
> A unique ID probe is often stable. A highly skewed tenant may need a different plan. Keep pool checkout time separate from plan analysis.[^1]

## Check yourself

> [!question]- Can the same placeholder switch ascending to descending?
> No. Choose separate approved query shapes for different grammar.[^1]

> [!question]- How do job_by_id and id differ in the prepared example?
> job_by_id identifies the statement. id is the input key for the changing parameter.[^1]

## Related

[[PostgreSQL Prepared Plans]] · [[_Drizzle ORM|Course map]] · [[Drizzle What Is New]]

[^1]: [[src 2026-12-20 drizzle query composition#Drizzle Prepared Queries]] · [[PostgreSQL Prepared Plans]] · [[src 2026-12-20 drizzle releases and lab]].
[^2]: [[src 2026-12-20 drizzle releases and lab]] · [[src 2026-12-20 drizzle query composition]].

> [!lesson-nav] Drizzle ORM · 26 of 37
> [[Drizzle Dynamic Queries|← Previous]] · [[_Drizzle ORM|Topic map]] · [[Drizzle Pagination|Next → Drizzle Pagination]]
