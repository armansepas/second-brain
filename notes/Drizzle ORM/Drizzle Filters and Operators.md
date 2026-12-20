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

# Drizzle Filters and Operators

> [!abstract] Build a search predicate
> The user types a lowercase w. They expect Web, but a closed job should never qualify, even when its title matches.[^1]

## Pattern

Use eq, ne, gt, gte, lt and lte for comparison. Use and, or and not to group tests explicitly. like matches a pattern and ilike uses case-insensitive matching in PostgreSQL. Here percent signs allow text on either side of the search term.[^1]

## Run the example

Use [[Drizzle PostgreSQL Setup]]. Save this as `src/13.ts` and run `npx tsx src/13.ts` from the project root. Start with the original three jobs.[^2]

```ts
import { db, pool } from './db.ts'
import { jobs } from './schema.ts'
import { eq, and, ilike } from 'drizzle-orm'
try {
  // Build a search predicate.
  const term = 'w'
  const predicate = and(eq(jobs.open, true), ilike(jobs.title, `%${term}%`))
  console.log(await db.select().from(jobs).where(predicate))
} finally { await pool.end() }
```

> [!ai] Verified
> ORM 0.45.4, Kit 0.31.11, TypeScript 7.1.2 and PostgreSQL 19.0. The w search returned only job 3, Web.[^2]

## Null semantics

**Why does equality with NULL miss a row with no closing date?**

SQL equality with NULL evaluates to unknown. Use isNull or isNotNull. WHERE keeps only true. A negated unknown is still unknown. Decide explicitly whether missing values should count.[^1]

## Membership

#level/mid **How would you filter a list of permitted team IDs?**

Use inArray on the scalar team ID. For no permitted teams return no rows. Use notInArray for exclusions with known non-null members. between includes both boundaries. Use half-open comparisons for adjacent time windows.[^1]

## Collection tests

#level/senior **A tag filter must match any selected skill. Which operator fits?**

Use arrayOverlaps for an intersection with a PostgreSQL array. arrayContains requires all requested members. arrayContained tests the reverse direction. For normalized links use exists or notExists on a correlated subquery to avoid multiplying parents.[^1]

## Pattern input

#level/senior **Parameter binding works but a search for percent matches everything. Why?**

Binding separates values from syntax. Percent and underscore still have wildcard meaning inside a LIKE pattern. Define whether search accepts patterns. For literal matching escape the escape character and wildcards consistently or choose a literal substring operation.[^1]

## Build a truth table

#level/mid Test Web, closed QA, an empty term and a literal underscore. Record the intended search semantics before implementing them.

> [!example]- Compare your result
> Web matches w. Closed QA never qualifies. A blank term matches all open titles here. An unescaped underscore matches one character.[^1]

## Check yourself

> [!question]- What would an empty term do with this pattern?
> Two percent signs match every non-null title. The open test still applies.[^1]

> [!question]- Why does equality with NULL miss a row with no closing date?
> SQL equality with NULL evaluates to unknown. Use isNull or isNotNull.[^1]

## Related

[[SQL Nulls and Predicates]] · [[_Drizzle ORM|Course map]] · [[Drizzle What Is New]]

[^1]: [[src 2026-12-20 drizzle reading rows#Drizzle Filters and Operators]] · [[SQL Nulls and Predicates]] · [[src 2026-12-20 drizzle releases and lab]].
[^2]: [[src 2026-12-20 drizzle releases and lab]] · [[src 2026-12-20 drizzle reading rows]].

> [!lesson-nav] Drizzle ORM · 13 of 37
> [[Drizzle Select and Projections|← Previous]] · [[_Drizzle ORM|Topic map]] · [[Drizzle Joins and Aliases|Next → Drizzle Joins and Aliases]]
