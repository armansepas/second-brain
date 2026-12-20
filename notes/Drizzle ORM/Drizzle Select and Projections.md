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

# Drizzle Select and Projections

> [!abstract] Choose the response fields
> A job card needs a title and remaining slots. Sending all columns makes a future internal field part of the response by accident.[^1]

## Pattern

A projection maps output keys to columns or expressions. Use select() for the whole mapped row and select({ role: jobs.title }) for a specific contract. Apply a deterministic order before taking a limit. The query below deliberately shows all statuses.[^1]

## Run the example

Use [[Drizzle PostgreSQL Setup]]. Save this as `src/12.ts` and run `npx tsx src/12.ts` from the project root. Start with the original three jobs.[^2]

```ts
import { db, pool } from './db.ts'
import { jobs } from './schema.ts'
import { asc } from 'drizzle-orm'
try {
  // Choose the response fields.
  console.log(await db.select({ role: jobs.title, remaining: jobs.slots })
    .from(jobs).orderBy(asc(jobs.id)).limit(2))
} finally { await pool.end() }
```

> [!ai] Verified
> ORM 0.45.4, Kit 0.31.11, TypeScript 7.1.2 and PostgreSQL 19.0. The first two cards were Rust with two slots and QA with one. QA is closed. Order alone does not filter it.[^2]

## Projection

**Does selecting role rename the database column?**

No. The property is named role in the returned object. The source remains jobs.title. Use a SQL alias when a subsequent SQL query must reference a computed field.[^1]

## Conditional fields

#level/mid **How can admins see slots without exposing them on the public path?**

Build a projection with a conditional object spread controlled by trusted authorization. The TypeScript result may make that key optional. Explicit public allowlists avoid accidentally returning new fields through a whole-row spread.[^1]

## Deduplication

#level/senior **Why do two rows survive selectDistinct when their titles match?**

DISTINCT compares the entire selected tuple, including any differing IDs. Project only the deduplication key for unique values. For one full row per team on PostgreSQL use selectDistinctOn with the team first in the order.[^1]

## Winning row

#level/senior **Which job does DISTINCT ON keep when two timestamps tie?**

It keeps the first under the supplied order. A tie without a final unique key leaves that choice unstable. Order by the grouping key, then descending time and a unique ID. A final display order across winners may require an outer query.[^1]

## Guard a projection

#level/mid Compare a public list with an internal list. Add a hypothetical salary column to the schema.

> [!example]- Compare your result
> An explicit role and remaining projection stays unchanged. A whole-row response can leak the new column through JSON serialization.[^1]

## Check yourself

> [!question]- How do you show the first two open jobs?
> Add where(eq(jobs.open, true)) before ordering. Expect Rust and Web.[^1]

> [!question]- Does selecting role rename the database column?
> No. The property is named role in the returned object.[^1]

## Related

[[SQL Overview]] · [[_Drizzle ORM|Course map]] · [[Drizzle What Is New]]

[^1]: [[src 2026-12-20 drizzle reading rows#Drizzle Select and Projections]] · [[SQL Overview]] · [[src 2026-12-20 drizzle releases and lab]].
[^2]: [[src 2026-12-20 drizzle releases and lab]] · [[src 2026-12-20 drizzle reading rows]].

> [!lesson-nav] Drizzle ORM · 12 of 37
> [[Drizzle Row Level Security|← Previous]] · [[_Drizzle ORM|Topic map]] · [[Drizzle Filters and Operators|Next → Drizzle Filters and Operators]]
