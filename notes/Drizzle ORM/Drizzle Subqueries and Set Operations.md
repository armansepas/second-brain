---
type: concept
status: draft
sources: ["[[src 2026-12-20 drizzle reports]]", "[[src 2026-12-20 drizzle releases and lab]]"]
created: 2026-12-20
updated: 2026-12-20
verified:
review_after: 2027-06-20
generated_by: "gpt-6.3-astra · medium · Codex (T3 Code)"
levels: [junior, mid, senior]
aliases: []
tags: [drizzle, enriched]
---

# Drizzle Subqueries and Set Operations

> [!abstract] Combine two candidate lists
> An open feed contains IDs 1 and 3. A featured selection also contains 1. The final screen should show each job once.[^1]

## Pattern

A common table expression (CTE) names a query for this statement. Define it with $with and attach it with with. Combine compatible projections with union. The final order uses the first output column.[^1]

```mermaid
flowchart TB
 A["Open IDs 1 and 3"] --> B["Union with ID 1"] --> C["Unique IDs 1 and 3"]
```
*Combine two candidate lists in the job board exercise.*[^1]

## Run the example

Use [[Drizzle PostgreSQL Setup]]. Save this as `src/16.ts` and run `npx tsx src/16.ts` from the project root. Start with the original three jobs.[^2]

```ts
import { db, pool } from './db.ts'
import { jobs } from './schema.ts'
import { sql, eq } from 'drizzle-orm'
try {
  // Combine two candidate lists.
  const live = db.$with('live').as(db.select({ id: jobs.id }).from(jobs)
    .where(eq(jobs.open, true)))
  const ids = db.with(live).select().from(live)
  console.log(await ids.union(db.select({ id: jobs.id }).from(jobs)
    .where(eq(jobs.id, 1))).orderBy(sql`1`))
} finally { await pool.end() }
```

> [!ai] Verified
> ORM 0.45.4, Kit 0.31.11, TypeScript 7.1.2 and PostgreSQL 19.0. IDs 1 and 3 appeared once each. Replacing union with unionAll retains both copies of 1.[^2]

## Scope

**What does as do for a subquery in FROM?**

It gives the derived table a name so the outer query can reference fields. For a computed SQL expression also alias that expression before reading it through the subquery.[^1]

## Duplicate handling

#level/mid **Which operation keeps every event from two feeds?**

unionAll appends both sets without deduplicating rows. union removes equal output tuples. It can introduce extra work and lose repeated events with identical projected values.[^1]

## Compatibility

#level/mid **Why reject a union of id then title with title then id?**

Set operations align columns by position and require compatible result types. Match key order and compatible selected fields in both builders. An identical-looking set of TypeScript property names is insufficient.[^1]

## Set difference

#level/senior **How can you find advertised IDs that have no eligible counterpart?**

Use except on matching ID projections. intersect instead keeps the overlap. Their All variants preserve multiplicities according to subtraction or minimum counts. Choose uniqueness deliberately.[^1]

## Ordering scope

#level/senior **Will sorting each branch give a globally sorted feed?**

No. Apply orderBy to the combined result for a final order. Per-branch order with limit can choose candidates. Apply a separate deterministic final order before paginating the combined set.[^1]

## Repeated work

#level/senior **Does giving an expensive query a CTE name guarantee a faster plan?**

No. The planner can inline or materialize eligible CTEs depending on usage and constraints. Inspect EXPLAIN with realistic filters. A named query can improve readability while blocking useful restriction pushdown in a materialized plan.[^1]

## Choose a set operation

#level/mid Combine the lists [1,3] and [1] using union, unionAll, intersect and except.

> [!example]- Compare your result
> Ignoring order, expect [1,3], [1,1,3], [1] and [3] respectively. Projecting title as well changes what counts as a duplicate.[^1]

## Check yourself

> [!question]- Does naming live create a table?
> No. It is scoped to one statement.[^1]

> [!question]- What does as do for a subquery in FROM?
> It gives the derived table a name so the outer query can reference fields.[^1]

## Related

[[SQL Set Operations]] · [[_Drizzle ORM|Course map]] · [[Drizzle What Is New]]

[^1]: [[src 2026-12-20 drizzle reports#Drizzle Subqueries and Set Operations]] · [[SQL Set Operations]] · [[src 2026-12-20 drizzle releases and lab]].
[^2]: [[src 2026-12-20 drizzle releases and lab]] · [[src 2026-12-20 drizzle reports]].

> [!lesson-nav] Drizzle ORM · 16 of 37
> [[Drizzle Grouping and Aggregates|← Previous]] · [[_Drizzle ORM|Topic map]] · [[Drizzle Defining Relations|Next → Drizzle Defining Relations]]
