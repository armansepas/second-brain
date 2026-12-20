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

# Drizzle Relational API Migration

> [!abstract] Migrate one query at a time
> A teammate pastes a current relation example into the stable project and defineRelations is missing. The guide and package are on different API generations.[^1]

## Pattern

First run the stable callback query. Then use an isolated RC.6 installation for the object-filter query below. Compare order, empty results and projected fields on identical data before changing application imports.[^1]

```mermaid
flowchart TB
 A["Stable callback"] --> B["Translate filter"] --> C["Compare result rows"]
```
*Migrate one query at a time in the job board exercise.*[^1]

## Run the example

Use [[Drizzle PostgreSQL Setup]]. Save this as `src/19.ts` and run `npx tsx src/19.ts` from the project root. Start with the original three jobs.[^2]

```ts
import { db, pool } from './db.ts'
import { jobs } from './schema.ts'
import { eq, asc } from 'drizzle-orm'
try {
  // Migrate one query at a time.
  console.log(await db.query.jobs.findMany({
    where: (j, { eq }) => eq(j.open, true),
    columns: { title: true }, orderBy: asc(jobs.id),
  }))
} finally { await pool.end() }
```

## Separate preview project

Create a sibling folder with its own package.json, set type to module, install drizzle-orm@1.0.0-rc.6, pg@8.23.1 and the same TypeScript tools. Use the same lab URL. Copy the compiler settings with rc.ts in include. Run `npx tsx rc.ts` from that folder. Never mix declarations from two installed ORM versions.[^2]

> [!example]- rc.ts
> ```ts
> import { defineRelations } from 'drizzle-orm'
> import { pgTable, integer, text, boolean } from 'drizzle-orm/pg-core'
> import { drizzle } from 'drizzle-orm/node-postgres'
> import { Pool } from 'pg'
> const jobs = pgTable('jobs', {
>   id: integer().primaryKey(), open: boolean().notNull(), title: text().notNull(),
> })
> const client = new Pool({ connectionString: process.env.DATABASE_URL })
> const relations = defineRelations({ jobs })
> const db = drizzle({ client, relations })
> try {
>   console.log(await db.query.jobs.findMany({
>     where: { open: true }, columns: { title: true }, orderBy: { id: 'asc' },
>   }))
> } finally { await client.end() }
> ```

> [!ai] Verified
> ORM 0.45.4, Kit 0.31.11, TypeScript 7.1.2 and PostgreSQL 19.0. Both 0.45.4 and 1.0.0-rc.6 returned Rust then Web on the baseline. Only the preview example uses defineRelations.[^2]

## Registration

**What changes at initialization in the preview?**

Build a central defineRelations map and pass it as relations to the driver. Stable examples register tables and separate relations declarations through schema. Keep each project on one API family.[^1]

## Sorting

#level/mid **How does the preview express ascending ID order?**

Use an orderBy object mapping id to asc, or a supported callback. Stable uses SQL order expressions. For callbacks use the scoped table. Verify ties and null ordering against baseline results.[^1]

## Absent input

#level/senior **Why does an optional field explicitly set to undefined break an RC filter?**

The preview rejects explicit undefined. Omit the key or use the documented EmptyFilter sentinel. Test a missing parameter separately from false and zero. Truthiness-based object construction can discard valid values.[^1]

## Existence

#level/senior **Is a preview relation filter with an empty object an existence check?**

No. An empty relation object is skipped. Use true for existence and false for absence. Version 2 also supports filtering through related rows and nested offsets. Compare a team with no jobs and one with closed jobs only before relying on equivalence.[^1]

## Compare semantics

#level/mid Run both versions on the same three jobs. Then try the closed-only case and a query with no matching records.

> [!example]- Compare your result
> The open list is Rust and Web. Closed-only should be QA. No matches should be an empty list. Never compare the two projects after only one fixture was changed.[^1]

## Check yourself

> [!question]- Should an early beta’s _relations import be the migration target?
> No. The current preview drivers use relational queries v2.[^1]

> [!question]- What changes at initialization in the preview?
> Build a central defineRelations map and pass it as relations to the driver.[^1]

## Related

[[SQL Relationships]] · [[_Drizzle ORM|Course map]] · [[Drizzle What Is New]]

[^1]: [[src 2026-12-20 drizzle relations#Drizzle Relational API Migration]] · [[SQL Relationships]] · [[src 2026-12-20 drizzle releases and lab]].
[^2]: [[src 2026-12-20 drizzle releases and lab]] · [[src 2026-12-20 drizzle relations]].

> [!lesson-nav] Drizzle ORM · 19 of 37
> [[Drizzle Nested Queries|← Previous]] · [[_Drizzle ORM|Topic map]] · [[Drizzle Inserts and Upserts|Next → Drizzle Inserts and Upserts]]
