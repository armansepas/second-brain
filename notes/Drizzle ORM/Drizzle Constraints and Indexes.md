---
type: concept
status: draft
sources: ["[[src 2026-12-20 drizzle database objects]]", "[[src 2026-12-20 drizzle releases and lab]]"]
created: 2026-12-20
updated: 2026-12-20
verified:
review_after: 2027-06-20
generated_by: "gpt-6.3-astra · medium · Codex (T3 Code)"
levels: [junior, mid, senior]
aliases: []
tags: [drizzle, enriched]
---

# Drizzle Constraints and Indexes

> [!abstract] Protect a business key
> Two recruiters post Rust for Core at once. A form check can race. The database must arbitrate the pair of team and title.[^1]

## Pattern

Use primaryKey for row identity, references for the parent and unique().on for a business key. A foreign key prevents orphaned team IDs. Add an index ordered for the team feed separately. Use check with a SQL expression for a row rule such as slots >= 0.[^1]

## Run the example

Use [[Drizzle PostgreSQL Setup]]. Save this as `src/8.ts` and run `npx tsx src/8.ts` from the project root. Start with the original three jobs.[^2]

```ts
import { db, pool } from './db.ts'
import { jobs } from './schema.ts'
import { sql, and } from 'drizzle-orm'
try {
  // Protect a business key.
  console.log((await db.execute(sql`
    select indexname from pg_indexes where tablename = 'jobs'
    and schemaname = 'public' order by indexname
  `)).rows) // Check what the migration actually built.
} finally { await pool.end() }
```

> [!ai] Verified
> ORM 0.45.4, Kit 0.31.11, TypeScript 7.1.2 and PostgreSQL 19.0. The catalog returned jobs_pkey, one_title and team_feed.[^2]

## Identity choices

**Why keep id as well as unique(team_id,title)?**

The ID stays stable through a title edit. The pair enforces a separate business rule. Use a composite primary key for a junction where the pair itself identifies a link. Reference composite keys with aligned foreignKey columns and foreignColumns.[^1]

## Matching keys

#level/mid **Can Rust and rust coexist under this constraint?**

With the ordinary case-sensitive comparison they can. A case-insensitive rule needs matching normalization. Consider a unique expression index on team and lower(title). Nullable fields may allow repeated nulls unless nullsNotDistinct is intended. Match the conflict target to the enforced rule.[^1]

## Index budget

#level/senior **Why keep team_feed when one_title already begins with team_id?**

The next field controls order within a team. One index orders titles, the other orders IDs. Compare EXPLAIN on representative data. Consider partial indexes with where for selective predicates, using for the access method and concurrently for supported online builds. Account for write cost and transaction restrictions.[^1]

## Review a foreign key

#level/mid Delete a parent team with jobs on paper. Compare NO ACTION, CASCADE, SET NULL and SET DEFAULT for this schema.

> [!example]- Compare your result
> The current reference blocks orphaning. Cascade removes dependents. SET NULL conflicts with not-null team_id. A default needs an existing replacement parent.[^1]

## Check yourself

> [!question]- Can Design also advertise Rust?
> Yes. Its team ID makes a different pair.[^1]

> [!question]- Why keep id as well as unique(team_id,title)?
> The ID stays stable through a title edit. The pair enforces a separate business rule.[^1]

## Related

[[SQL Constraints]] · [[_Drizzle ORM|Course map]] · [[Drizzle What Is New]]

[^1]: [[src 2026-12-20 drizzle database objects#Drizzle Constraints and Indexes]] · [[SQL Constraints]] · [[src 2026-12-20 drizzle releases and lab]].
[^2]: [[src 2026-12-20 drizzle releases and lab]] · [[src 2026-12-20 drizzle database objects]].

> [!lesson-nav] Drizzle ORM · 8 of 37
> [[Drizzle Custom Types|← Previous]] · [[_Drizzle ORM|Topic map]] · [[Drizzle Schemas and Sequences|Next → Drizzle Schemas and Sequences]]
