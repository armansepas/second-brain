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

# Drizzle Dynamic Queries

> [!abstract] Keep mandatory filters intact
> A recruiter can toggle open jobs. The team restriction must survive every combination of optional filters.[^1]

## Pattern

Build an array of SQL expressions beginning with the required predicate. Push optional expressions and apply and once. A dynamic builder relaxes type restrictions for reusable query helpers. It does not supply authorization.[^1]

```mermaid
flowchart TB
 A["Required scope"] --> B["Optional filters"] --> C["One WHERE"]
```
*Keep mandatory filters intact in the job board exercise.*[^1]

## Run the example

Use [[Drizzle PostgreSQL Setup]]. Save this as `src/25.ts` and run `npx tsx src/25.ts` from the project root. Start with the original three jobs.[^2]

```ts
import { db, pool } from './db.ts'
import { jobs } from './schema.ts'
import { eq, and, SQL } from 'drizzle-orm'
try {
  // Keep mandatory filters intact.
  const rules: SQL[] = [eq(jobs.teamId, 1)]
  const onlyOpen = true
  if (onlyOpen) rules.push(eq(jobs.open, true))
  const q = db.select().from(jobs).$dynamic()
  console.log(await q.where(and(...rules)).orderBy(jobs.id))
} finally { await pool.end() }
```

> [!ai] Verified
> ORM 0.45.4, Kit 0.31.11, TypeScript 7.1.2 and PostgreSQL 19.0. The stable fixture returned Rust and Web for team 1. The query still constrains the team when the toggle is off.[^2]

## Builder modes

**Why is a second where rejected on a conventional builder?**

The static API models a single WHERE clause. Construct one expression with and or or. Use $dynamic for functions that extend an existing builder. Repeated where calls are not an automatic merge and can replace earlier conditions.[^1]

## Helper types

#level/mid **How can a pagination helper preserve the caller’s inferred columns?**

Use a generic builder constrained to PgSelect and return the extended builder. Avoid casting to any or a fixed row shape. A helper that adds joins can change nullability and result shape. Test its inferred return type at the call site.[^1]

## Scope regression

#level/senior **How do you catch a leaked team filter if all test jobs belong to Core?**

Add an eligible listing in another team. Assert it stays absent for each toggle combination. Inspect toSQL and parameters as well. A green test on a single-tenant fixture cannot distinguish scoped and unscoped reads.[^1]

## Exercise optional scope

#level/mid Use four fixtures combining the right and wrong teams with open and closed status. Test both toggle values.

> [!example]- Compare your result
> With the flag off, only the two correct-team jobs qualify. With it on, only that team’s open job qualifies.[^1]

## Check yourself

> [!question]- Should onlyOpen=false restrict results to closed jobs?
> Here false means remove the optional test. Use a separate state to request closed-only.[^1]

> [!question]- Why is a second where rejected on a conventional builder?
> The static API models a single WHERE clause. Construct one expression with and or or.[^1]

## Related

[[SQL Nulls and Predicates]] · [[_Drizzle ORM|Course map]] · [[Drizzle What Is New]]

[^1]: [[src 2026-12-20 drizzle query composition#Drizzle Dynamic Queries]] · [[SQL Nulls and Predicates]] · [[src 2026-12-20 drizzle releases and lab]].
[^2]: [[src 2026-12-20 drizzle releases and lab]] · [[src 2026-12-20 drizzle query composition]].

> [!lesson-nav] Drizzle ORM · 25 of 37
> [[Drizzle SQL Templates|← Previous]] · [[_Drizzle ORM|Topic map]] · [[Drizzle Prepared Queries|Next → Drizzle Prepared Queries]]
