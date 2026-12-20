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

# Drizzle Schemas and Sequences

> [!abstract] A namespace and a counter
> The audit subsystem needs a changes table without colliding with a table of the same name in public. It also needs revision numbers.[^1]

## Pattern

Use pgSchema to qualify objects. Its table, enum and sequence builders share that namespace. A sequence generates numbers. Merely declaring one does not connect it to an integer column.[^1]

## Run the example

Use [[Drizzle PostgreSQL Setup]]. Save this as `src/9.ts` and run `npx tsx src/9.ts` from the project root. Start with the original three jobs.[^2]

```ts
import { db, pool } from './db.ts'
import { integer, pgSchema } from 'drizzle-orm/pg-core'
try {
  // A namespace and a counter.
  const audit = pgSchema('audit')
  const revision = audit.sequence('revision', { startWith: 100 })
  const changes = audit.table('changes', { id: integer().primaryKey() })
  console.log(revision.seqName, db.select().from(changes).toSQL())
} finally { await pool.end() }
```

> [!ai] Verified
> ORM 0.45.4, Kit 0.31.11, TypeScript 7.1.2 and PostgreSQL 19.0. The plan references audit.changes. The sequence is named revision. No DDL ran.[^2]

## Object names

**What does a PostgreSQL schema add to a table name?**

It identifies a namespace within one database. Explicit qualification avoids relying on the session search path. It does not grant privileges or create a separate connection.[^1]

## Counter controls

#level/mid **What settings matter when a revision counter approaches its upper bound?**

Review startWith, increment, minValue, maxValue, cache and cycle. Cycling can reuse numbers while older rows still exist. Raise capacity or migrate to a larger representation before exhaustion.[^1]

## Ordering guarantees

#level/senior **Can you infer commit order from a sequence?**

No. Allocation and commit are separate events. Aborted writers can leave gaps. Use identity or a nextval default to allocate IDs. If a gapless business ledger is mandatory, coordinate finalization separately and measure its contention.[^1]

## Inspect qualification

#level/mid Build the same table name in a second namespace and compare the qualified names in the resulting SQL.

> [!example]- Compare your result
> The schema name must change with the declaration. A runtime schema value needs an authorized allowlist. A name is not an access-control mechanism.[^1]

## Check yourself

> [!question]- Will inserting a row automatically assign revision 100?
> No. This declaration does not set a column default.[^1]

> [!question]- What does a PostgreSQL schema add to a table name?
> It identifies a namespace within one database.[^1]

## Related

[[SQL Tables and Keys]] · [[_Drizzle ORM|Course map]] · [[Drizzle What Is New]]

[^1]: [[src 2026-12-20 drizzle database objects#Drizzle Schemas and Sequences]] · [[SQL Tables and Keys]] · [[src 2026-12-20 drizzle releases and lab]].
[^2]: [[src 2026-12-20 drizzle releases and lab]] · [[src 2026-12-20 drizzle database objects]].

> [!lesson-nav] Drizzle ORM · 9 of 37
> [[Drizzle Constraints and Indexes|← Previous]] · [[_Drizzle ORM|Topic map]] · [[Drizzle Views|Next → Drizzle Views]]
