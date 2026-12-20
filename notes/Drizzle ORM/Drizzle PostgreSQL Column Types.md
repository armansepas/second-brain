---
type: concept
status: draft
sources: ["[[src 2026-12-20 drizzle schema types]]", "[[src 2026-12-20 drizzle releases and lab]]"]
created: 2026-12-20
updated: 2026-12-20
verified:
review_after: 2027-06-20
generated_by: "gpt-6.3-astra · medium · Codex (T3 Code)"
levels: [junior, mid, senior]
aliases: []
tags: [drizzle, enriched]
---

# Drizzle PostgreSQL Column Types

> [!abstract] Pay without rounding surprises
> A salary arrives as a decimal and a job timestamp crosses time zones. PostgreSQL storage and JavaScript representation are two separate choices.[^1]

## Pattern

Use smallint, integer or bigint for whole counts, numeric for exact decimals, real or doublePrecision for approximate values. Numeric precision counts total digits and scale counts fractional digits. Prefer text for unrestricted labels, varchar for bounded length and char only for fixed-width semantics.[^1]

## Run the example

Use [[Drizzle PostgreSQL Setup]]. Save this as `src/5.ts` and run `npx tsx src/5.ts` from the project root. Start with the original three jobs.[^2]

```ts
import { db, pool } from './db.ts'
import { pgTable, numeric, bigint, timestamp, text } from 'drizzle-orm/pg-core'
try {
  // Pay without rounding surprises.
  const pay = pgTable('pay', {
    amount: numeric({ precision: 12, scale: 2 }).notNull(),
    cents: bigint({ mode: 'bigint' }),
    posted: timestamp({ withTimezone: true, mode: 'date' }),
    labels: text().array(),
  })
  console.log(db.select().from(pay).toSQL()) // Declaration only.
} finally { await pool.end() }
```

> [!ai] Verified
> ORM 0.45.4, Kit 0.31.11, TypeScript 7.1.2 and PostgreSQL 19.0. The query projects four fields. This declaration exercise prints SQL without creating pay.[^2]

## Time and arrays

**Which type fits a posted instant and which fits an application deadline date?**

Use timestamp with time zone for an instant and date for a calendar day. Date mode yields JavaScript Date where supported. String mode leaves parsing to you. Time and interval model clock values and durations. A PostgreSQL array groups same-type values. An empty array and SQL NULL carry different meanings.[^1]

## Range and representation

#level/mid **Why does the identifier 9007199254740993 break a number-based client?**

It exceeds JavaScript’s safe integer range. Use bigint mode or transport decimal strings. Test round trips at the boundary, including JSON serialization. BigInt needs an explicit JSON representation. Decimal money also needs a deliberate scale and rounding policy.[^1]

## Specialized fields

#level/senior **Does a typed JSONB preferences object enforce the shape of every stored document?**

No. $type narrows TypeScript usage, while runtime validation and database checks protect other writers. Choose jsonb for queryable documents, normalized tables for keys and joins, pgEnum for a database vocabulary and text enum hints for inference only. UUID, inet/cidr, MAC addresses, point and line carry specialized semantics. Check installed exports before copying newer binary or extension types.[^1]

## Choose a representation

#level/mid Compare titles, integer cents, fractional salaries and a tag list. Decide which operations belong in SQL and which in the client.

> [!example]- Compare your result
> Use integer comparisons for small exact counts. Keep decimal strings until conversion is deliberate. For an empty text array default use an explicitly typed empty array such as ARRAY[]::text[].[^1]

## Check yourself

> [!question]- Can a numeric column alone prevent JavaScript rounding?
> No. Keep exact decimal strings or an exact arithmetic representation across the application boundary.[^1]

> [!question]- Which type fits a posted instant and which fits an application deadline date?
> Use timestamp with time zone for an instant and date for a calendar day.[^1]

## Related

[[SQL Types and Expressions]] · [[_Drizzle ORM|Course map]] · [[Drizzle What Is New]]

[^1]: [[src 2026-12-20 drizzle schema types#Drizzle PostgreSQL Column Types]] · [[SQL Types and Expressions]] · [[src 2026-12-20 drizzle releases and lab]].
[^2]: [[src 2026-12-20 drizzle releases and lab]] · [[src 2026-12-20 drizzle schema types]].

> [!lesson-nav] Drizzle ORM · 5 of 37
> [[Drizzle Schema Declarations|← Previous]] · [[_Drizzle ORM|Topic map]] · [[Drizzle Defaults and Generated Columns|Next → Drizzle Defaults and Generated Columns]]
