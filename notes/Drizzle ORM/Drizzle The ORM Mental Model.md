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

# Drizzle The ORM Mental Model

> [!abstract] From a job card to SQL
> A recruiter wants the title of job 1. You can ask for a single field without handing the rest of the job to the UI. An object-relational mapper (ORM) connects application objects to database rows.[^1]

## Pattern

Start with a projection, the fields you want back. Select from a table, add a predicate (the row test), then await the builder. Run lesson 2’s setup before executing the examples. The lab has Core with Rust, QA and Web, and Design with no jobs.[^1]

```mermaid
flowchart TB
 A["Typed select"] --> B["SQL and parameters"] --> C["PostgreSQL"] --> D["One title"]
```
*From a job card to SQL in the job board exercise.*[^1]

## Run the example

Use [[Drizzle PostgreSQL Setup]]. Save this as `src/1.ts` and run `npx tsx src/1.ts` from the project root. Start with the original three jobs.[^2]

```ts
import { db, pool } from './db.ts'
import { jobs } from './schema.ts'
import { eq, and, SQL } from 'drizzle-orm'
try {
  // From a job card to SQL.
  const query = db.select({ role: jobs.title }).from(jobs).where(eq(jobs.id, 1))
  console.log(query.toSQL()) // Inspect SQL and values before executing.
  console.log(await query)
} finally { await pool.end() }
```

> [!ai] Verified
> ORM 0.45.4, Kit 0.31.11, TypeScript 7.1.2 and PostgreSQL 19.0. The generated SQL selects title with $1. Its parameter array is [1]. The result is [{ role: 'Rust' }].[^2]

## Boundaries

**What does headless mean here?**

Drizzle supplies a library you call from your own modules. The driver transports requests, ORM builds and maps them, Kit manages schema changes. You can use the SQL builder with an independently managed database.[^1]

## Inspection

#level/mid **Does calling `toSQL()` insert or fetch anything?**

It compiles the builder into SQL text and bound values. Awaiting the query executes it. Compare the placeholder positions with the parameters before blaming PostgreSQL for a wrong filter.[^1]

## Result shape

#level/senior **Should a team dashboard use a join or a relation?**

Choose the result shape first. A join returns flat combinations. Relational queries can return one team with a jobs array. Use explicit joins for grouped reporting. For a nested response inspect the generated query and bound the child list before accepting its cost.[^1]

## Contract drift

#level/senior **How can a typed query fail after deployment?**

Its types came from the imported declaration. A database can still be missing the selected column. Compare the migration journal and catalog on the targeted database. Roll out an additive change before code that needs it. A clean build only checked the application.[^1]

## Inspect a change

#level/mid Change the selected key from role to label and compare the plan before and after.

> [!example]- Compare your result
> The SQL column stays title while the object key changes. Adding a second column changes the SELECT list.[^1]

## Check yourself

> [!question]- Request id 99 instead. What does the UI receive?
> An empty array. Check its length before reading the first row.[^1]

> [!question]- What does headless mean here?
> Drizzle supplies a library you call from your own modules.[^1]

## Related

[[SQL Overview]] · [[_Drizzle ORM|Course map]] · [[Drizzle What Is New]]

[^1]: [[src 2026-12-20 drizzle connections#Drizzle The ORM Mental Model]] · [[SQL Overview]] · [[src 2026-12-20 drizzle releases and lab]].
[^2]: [[src 2026-12-20 drizzle releases and lab]] · [[src 2026-12-20 drizzle connections]].

> [!lesson-nav] Drizzle ORM · 1 of 37
> [[_Drizzle ORM|← Previous]] · [[_Drizzle ORM|Topic map]] · [[Drizzle PostgreSQL Setup|Next → Drizzle PostgreSQL Setup]]
