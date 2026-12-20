---
type: concept
status: draft
sources: ["[[src 2026-12-20 drizzle relations]]", "[[src 2026-12-20 drizzle releases and lab]]"]
created: 2026-12-20
updated: 2026-12-20
verified:
review_after: 2027-06-20
generated_by: "gpt-6.3-astra · medium · Codex (T3 Code)"
levels: [junior, mid, senior]
aliases: []
tags: [drizzle, enriched]
---

# Drizzle Nested Queries

> [!abstract] One child per team
> The homepage needs each team and its latest open job. One global limit can silently hide Design.[^1]

## Pattern

Use findMany for parents. Inside with, request the child relation and apply its own columns, where, orderBy and limit. Inside a callback use its table parameter so the SQL alias matches the current scope.[^1]

## Run the example

Use [[Drizzle PostgreSQL Setup]]. Save this as `src/18.ts` and run `npx tsx src/18.ts` from the project root. Start with the original three jobs.[^2]

```ts
import { db, pool } from './db.ts'
import { jobs, teams } from './schema.ts'
import { eq, asc, desc } from 'drizzle-orm'
try {
  // One child per team.
  console.log(await db.query.teams.findMany({
    orderBy: asc(teams.id),
    columns: { name: true },
    with: { jobs: {
      columns: { title: true }, limit: 1,
      where: (j, { eq }) => eq(j.open, true),
      orderBy: (j, { desc }) => desc(j.id),
    } },
  }))
} finally { await pool.end() }
```

> [!ai] Verified
> ORM 0.45.4, Kit 0.31.11, TypeScript 7.1.2 and PostgreSQL 19.0. Core has Web, the highest open ID. Design has an empty jobs array. The console may collapse the nested object.[^2]

## Optional results

**How do findMany and findFirst represent misses?**

findMany returns an empty array. findFirst returns undefined. A parent can exist even if its child array is empty. Handle both levels of absence independently.[^1]

## Field selection

#level/mid **How can you return names and job titles without returning IDs?**

Project columns at each level. Use true for included keys or an exclusion-only map using false. An empty columns object can leave only requested relations. Avoid mixing modes. Include keys needed by the UI for identity.[^1]

## Filter location

#level/senior **Does filtering nested jobs to open remove empty teams?**

No. It restricts children under each parent. To require an eligible child on stable, filter parents with a correlated exists in the SQL builder. Verify parent count separately from child count.[^1]

## Deep pages

#level/senior **How can a single nested query still overload a service?**

An unbounded parent page times unbounded children creates large payloads and decoding work. Bound both levels, order each deterministically and inspect generated SQL. Stable relational offset is top-level. Use a separate child query for deeper pages. Use aliased extras for computed fields and explicit SQL for grouped aggregates.[^1]

## Inspect the nested result

#level/mid Replace the outer log with JSON serialization of the awaited result. Check both children arrays.

> [!example]- Compare your result
> Core should contain one Web title. Design should contain an empty array. Verify the count before attempting to read index zero.[^1]

## Assert the whole response

#level/senior The console shortens nested objects. Compare the full structure to catch a title attached to the wrong team or a missing empty array.[^1]

Run this independent check on the **original three jobs** after [[Drizzle Bulk Writes#Restore the initial fixture|restoring the fixture]]. Save as `src/proof18.ts` and run `npx tsx src/proof18.ts`. A passing assertion exits silently.[^2]

> [!example]- src/proof18.ts
> ```ts
> import assert from 'node:assert/strict'
> import { and, asc, desc, eq, gt, or, sql } from 'drizzle-orm'
> import { db, pool } from './db.ts'
> import { teams, jobs } from './schema.ts'
>
> try {
>   // Nested eligibility keeps the empty team.
>   const parents = await db.query.teams.findMany({
>     columns: { name: true }, orderBy: asc(teams.id),
>     with: { jobs: { columns: { title: true }, limit: 1,
>       where: (j, { eq }) => eq(j.open, true),
>       orderBy: (j, { desc }) => desc(j.id) } },
>   })
>   assert.deepEqual(parents, [{ name: 'Core', jobs: [{ title: 'Web' }] },
>     { name: 'Design', jobs: [] }])
> } finally { await pool.end() }
> ```

## Check yourself

> [!question]- Which ID wins if you remove the status filter?
> Web still wins with these rows. Add a higher closed ID to expose the difference.[^1]

> [!question]- How do findMany and findFirst represent misses?
> findMany returns an empty array. findFirst returns undefined.[^1]

## Related

[[SQL Joins]] · [[_Drizzle ORM|Course map]] · [[Drizzle What Is New]]

[^1]: [[src 2026-12-20 drizzle relations#Drizzle Nested Queries]] · [[SQL Joins]] · [[src 2026-12-20 drizzle releases and lab]].
[^2]: [[src 2026-12-20 drizzle releases and lab]] · [[src 2026-12-20 drizzle relations]].

> [!lesson-nav] Drizzle ORM · 18 of 37
> [[Drizzle Defining Relations|← Previous]] · [[_Drizzle ORM|Topic map]] · [[Drizzle Relational API Migration|Next → Drizzle Relational API Migration]]
