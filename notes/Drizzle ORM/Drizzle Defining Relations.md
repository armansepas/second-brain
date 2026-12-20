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

# Drizzle Defining Relations

> [!abstract] Connect jobs to their owners
> Both tables exist, but a nested card needs to know which team owns the job. Declare that navigation separately from the database constraint.[^1]

## Pattern

Stable relations() attaches named edges to a table. one supplies local fields and referenced parent columns. many describes the reverse list. Pass the exported tables and relation objects together as schema in drizzle(pool, { schema }).[^1]

```mermaid
flowchart TB
 A["Team"] --> B["Many jobs"] --> C["Each job has one team"]
```
*Connect jobs to their owners in the job board exercise.*[^1]

## Stable declarations

```ts
// In src/schema.ts after declaring the tables
export const teamLinks = relations(teams, ({ many }) => ({ jobs: many(jobs) }))
export const jobLinks = relations(jobs, ({ one }) => ({
  team: one(teams, { fields: [jobs.teamId], references: [teams.id] }),
}))
```

## Run the example

Use [[Drizzle PostgreSQL Setup]]. Save this as `src/17.ts` and run `npx tsx src/17.ts` from the project root. Start with the original three jobs.[^2]

```ts
import { db, pool } from './db.ts'
import { jobs } from './schema.ts'
import { eq } from 'drizzle-orm'
try {
  // Connect jobs to their owners.
  console.log(await db.query.jobs.findFirst({
    where: eq(jobs.id, 1), with: { team: true },
  })) // A single object includes its parent.
} finally { await pool.end() }
```

> [!ai] Verified
> ORM 0.45.4, Kit 0.31.11, TypeScript 7.1.2 and PostgreSQL 19.0. Job 1 included the Core team object. The foreign key was created by references, not by relations.[^2]

## Enforcement

**Does declaring a relation stop an invalid team ID?**

No. It describes traversal for the query API. A database foreign key enforces the reference. Migrations should contain the actual reference if orphan rows are forbidden, including for writers outside Drizzle.[^1]

## Cardinality

#level/mid **What turns a many-to-one link into a true one-to-one constraint?**

Enforce uniqueness on the referencing key as well as its foreign key. A one helper describes the requested shape. Without uniqueness, multiple referencing rows can still target one parent.[^1]

## Ambiguity

#level/senior **How would you distinguish hiring team and billing team on the same job?**

Use separate keys and pair each stable relation with a matching relationName on its reverse edge. Names alone cannot fix the wrong field mapping. Use a fixture where the teams differ and assert both traversals.[^1]

## Many-to-many

#level/senior **How do you keep the same skill from being assigned twice?**

Model job_skills with two references and a composite primary or unique key. Stable nested reads traverse the junction explicitly. Store relationship attributes there, such as required experience. A polymorphic ID with no single target loses ordinary foreign-key protection.[^1]

## Break the mapping

#level/mid Imagine linking jobs.id to teams.id instead of using teamId. Check job 3 as well as job 1.

> [!example]- Compare your result
> Job 1 could appear correct by coincidence. Job 3 belongs to Core but no team 3 exists. A nonmatching fixture exposes the bug.[^1]

## Check yourself

> [!question]- What happens when you request ID 999 with findFirst?
> There is no object. Handle undefined before accessing team.[^1]

> [!question]- Does declaring a relation stop an invalid team ID?
> No. It describes traversal for the query API. A database foreign key enforces the reference.[^1]

## Related

[[SQL Relationships]] · [[_Drizzle ORM|Course map]] · [[Drizzle What Is New]]

[^1]: [[src 2026-12-20 drizzle relations#Drizzle Defining Relations]] · [[SQL Relationships]] · [[src 2026-12-20 drizzle releases and lab]].
[^2]: [[src 2026-12-20 drizzle releases and lab]] · [[src 2026-12-20 drizzle relations]].

> [!lesson-nav] Drizzle ORM · 17 of 37
> [[Drizzle Subqueries and Set Operations|← Previous]] · [[_Drizzle ORM|Topic map]] · [[Drizzle Nested Queries|Next → Drizzle Nested Queries]]
