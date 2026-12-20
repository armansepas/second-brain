---
type: concept
status: draft
sources: ["[[src 2026-12-20 drizzle reading rows]]", "[[src 2026-12-20 drizzle releases and lab]]"]
created: 2026-12-20
updated: 2026-12-20
verified:
review_after: 2027-06-20
generated_by: "gpt-6.3-astra · medium · Codex (T3 Code)"
levels: [junior, mid, senior]
aliases: []
tags: [drizzle, enriched]
---

# Drizzle Joins and Aliases

> [!abstract] Keep teams that have no jobs
> The dashboard lost Design when the open-jobs filter was added. Decide whether an empty team should still appear before choosing the join.[^1]

## Pattern

A left join preserves each left row. Put the open test in ON to restrict which right rows match. A subsequent WHERE on the right can remove the null-extended row that represents an empty team.[^1]

```mermaid
flowchart TB
 A["Two teams"] --> B["Match open jobs"] --> C["Keep empty Design"]
```
*Keep teams that have no jobs in the job board exercise.*[^1]

## Run the example

Use [[Drizzle PostgreSQL Setup]]. Save this as `src/14.ts` and run `npx tsx src/14.ts` from the project root. Start with the original three jobs.[^2]

```ts
import { db, pool } from './db.ts'
import { jobs, teams } from './schema.ts'
import { eq, and } from 'drizzle-orm'
import { alias } from 'drizzle-orm/pg-core'
try {
  // Keep teams that have no jobs.
  const post = alias(jobs, 'post')
  console.log(await db.select({ team: teams.name, job: post.title }).from(teams)
    .leftJoin(post, and(eq(teams.id, post.teamId), eq(post.open, true)))
    .orderBy(teams.id, post.id))
} finally { await pool.end() }
```

> [!ai] Verified
> ORM 0.45.4, Kit 0.31.11, TypeScript 7.1.2 and PostgreSQL 19.0. Core matched Rust and Web. Design had a null job field.[^2]

## Preservation

**When would innerJoin be a better fit than leftJoin?**

Use innerJoin when both sides must exist. It drops teams without a matching job. rightJoin preserves the right side and fullJoin preserves both. crossJoin pairs every combination, so check the product of the input counts.[^1]

## Aliases

#level/mid **How can one job reference another job as its replacement?**

Give the second occurrence a distinct alias and join the replacement ID to that alias’s ID. Use the alias consistently in conditions and selections. A left join keeps jobs without a replacement. Nested selection can make the whole related object nullable.[^1]

## Cardinality

#level/senior **Why did one team with three jobs and two contacts produce six rows?**

Two independent child joins multiply matching combinations. Aggregate each child collection separately or use existence tests if only presence matters. DISTINCT cannot reconstruct missing business meaning from arbitrary projections.[^1]

## Per-parent limits

#level/senior **How do you return the newest open job per team and keep empty teams?**

Use leftJoinLateral with a correlated subquery ordered by recency and a tie-breaker, limited to one. A global limit applies to the entire result. Inner lateral drops empty parents. Compare a per-team index probe with a ranked set for many parents.[^1]

## Move a predicate

#level/mid Move the child status predicate from ON into WHERE and predict the row count.

> [!example]- Compare your result
> The baseline drops from three rows to two because the missing child produces a null comparison. Compare team IDs as well as row counts.[^1]

## Keep one row per team

#level/senior The inner lookup uses the outer team ID. Sorting inside that lookup means each team gets its own first row. The left join supplies a null title when Design has no match.[^1]

Run this independent check on the **original three jobs** after [[Drizzle Bulk Writes#Restore the initial fixture|restoring the fixture]]. Save as `src/proof14.ts` and run `npx tsx src/proof14.ts`. A passing assertion exits silently.[^2]

> [!example]- src/proof14.ts
> ```ts
> import assert from 'node:assert/strict'
> import { and, asc, desc, eq, gt, or, sql } from 'drizzle-orm'
> import { db, pool } from './db.ts'
> import { teams, jobs } from './schema.ts'
>
> try {
>   // Per-team lookup. An ordinary LIMIT 1 would eliminate a team.
>   const newest = db.select({ title: jobs.title }).from(jobs)
>     .where(and(eq(jobs.teamId, teams.id), eq(jobs.open, true)))
>     .orderBy(desc(jobs.id)).limit(1).as('newest')
>   const cards = await db.select({ team: teams.name, title: newest.title })
>     .from(teams).leftJoinLateral(newest, sql`true`).orderBy(teams.id)
>   assert.deepEqual(cards, [{ team: 'Core', title: 'Web' }, { team: 'Design', title: null }])
> } finally { await pool.end() }
> ```

## Check yourself

> [!question]- What changes if you move the open test to WHERE?
> The Design row disappears because its missing child does not satisfy equality with true.[^1]

> [!question]- When would innerJoin be a better fit than leftJoin?
> Use innerJoin when both sides must exist. It drops teams without a matching job.[^1]

## Related

[[SQL Joins]] · [[_Drizzle ORM|Course map]] · [[Drizzle What Is New]]

[^1]: [[src 2026-12-20 drizzle reading rows#Drizzle Joins and Aliases]] · [[SQL Joins]] · [[src 2026-12-20 drizzle releases and lab]].
[^2]: [[src 2026-12-20 drizzle releases and lab]] · [[src 2026-12-20 drizzle reading rows]].

> [!lesson-nav] Drizzle ORM · 14 of 37
> [[Drizzle Filters and Operators|← Previous]] · [[_Drizzle ORM|Topic map]] · [[Drizzle Grouping and Aggregates|Next → Drizzle Grouping and Aggregates]]
