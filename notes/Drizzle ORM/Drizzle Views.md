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

# Drizzle Views

> [!abstract] Expose the hiring feed
> Several reports repeat the same open-job filter. Move the shared definition into a database view and let callers select its columns.[^1]

## Pattern

Use pgView().as with a query builder for inferred columns. Raw SQL definitions need an explicit column contract. Use existing() for an externally managed view. Deploy the definition before selecting from it.[^1]

## Run the example

Use [[Drizzle PostgreSQL Setup]]. Save this as `src/10.ts` and run `npx tsx src/10.ts` from the project root. Start with the original three jobs.[^2]

```ts
import { db, pool } from './db.ts'
import { jobs } from './schema.ts'
import { eq } from 'drizzle-orm'
import { pgView } from 'drizzle-orm/pg-core'
try {
  // Expose the hiring feed.
  const feed = pgView('feed').as(qb => qb.select({ title: jobs.title })
    .from(jobs).where(eq(jobs.open, true)))
  console.log(db.select().from(feed).toSQL()) // The database still needs DDL.
} finally { await pool.end() }
```

> [!ai] Verified
> ORM 0.45.4, Kit 0.31.11, TypeScript 7.1.2 and PostgreSQL 19.0. The plan reads feed. It does not create that view.[^2]

## View contract

**Why give a computed view expression an alias?**

Downstream queries need an addressable column name. A TypeScript object key alone may not name a SQL expression. Give raw expressions a stable SQL alias and check the generated DDL.[^1]

## Refresh cost

#level/mid **Why choose pgMaterializedView for an expensive daily report?**

It stores query results so repeated reads can avoid recomputing the full report. The cost moves to refresh and storage. Decide how stale the report may become. A view created with no data needs a refresh before reading.[^1]

## Concurrent refresh

#level/senior **Could a dashboard refresh without blocking all readers?**

Consider refreshMaterializedView(view).concurrently() for a populated view with a suitable unique index. Verify eligibility and schedule one refresh at a time. Concurrent refresh has overhead. A live vacancy count may need a direct query instead.[^1]

## Test an old report

#level/mid Simulate a close after the last materialized refresh and before the next request.

> [!example]- Compare your result
> A stored report can show the old job until refresh. For live vacancy checks issue a fresh guarded write even if the report advertised a slot.[^1]

## Check yourself

> [!question]- Will a plain view store yesterday’s results?
> No. It evaluates its defining query when read.[^1]

> [!question]- Why give a computed view expression an alias?
> Downstream queries need an addressable column name.[^1]

## Related

[[SQL Views and Materialized Views]] · [[_Drizzle ORM|Course map]] · [[Drizzle What Is New]]

[^1]: [[src 2026-12-20 drizzle database objects#Drizzle Views]] · [[SQL Views and Materialized Views]] · [[src 2026-12-20 drizzle releases and lab]].
[^2]: [[src 2026-12-20 drizzle releases and lab]] · [[src 2026-12-20 drizzle database objects]].

> [!lesson-nav] Drizzle ORM · 10 of 37
> [[Drizzle Schemas and Sequences|← Previous]] · [[_Drizzle ORM|Topic map]] · [[Drizzle Row Level Security|Next → Drizzle Row Level Security]]
