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

# Drizzle Custom Types

> [!abstract] Own the conversion boundary
> An external billing table stores integer cents as numeric text on the wire. The domain wants bigint without losing a digit.[^1]

## Pattern

Declare the application type as data and the driver representation as driverData. dataType returns the SQL type name. toDriver encodes writes and fromDriver decodes results. Keep conversion pure and test both directions.[^1]

## Run the example

Use [[Drizzle PostgreSQL Setup]]. Save this as `src/7.ts` and run `npx tsx src/7.ts` from the project root. Start with the original three jobs.[^2]

```ts
import { db, pool } from './db.ts'
import { pgTable, numeric, bigint, customType } from 'drizzle-orm/pg-core'
try {
  // Own the conversion boundary.
  const price = customType<{ data: bigint, driverData: string }>({
    dataType: () => 'numeric(20,0)',
    toDriver: v => v.toString(),
    fromDriver: s => BigInt(s),
  })
  const fees = pgTable('fees', { cents: price().notNull() })
  console.log(db.insert(fees).values({ cents: 9007199254740993n }).toSQL())
} finally { await pool.end() }
```

> [!ai] Verified
> ORM 0.45.4, Kit 0.31.11, TypeScript 7.1.2 and PostgreSQL 19.0. The bound parameter was the string 9007199254740993. The lab checked encoding only.[^2]

## One conversion

**Which function runs when sending a custom value to the driver?**

toDriver converts the application value to the agreed wire representation. fromDriver handles the opposite direction. A type assertion alone performs neither conversion.[^1]

## Configurable types

#level/mid **How do you vary a custom type’s length across columns?**

Declare a config type and read it in dataType(config). Use configRequired when omission is invalid. Validate the configured length before constructing type SQL. The declared notNull and default flags must agree with the actual builder behavior.[^1]

## Driver changes

#level/senior **A driver upgrade now returns a parsed value. What must you retest?**

Test actual driver results and ORM reads separately. A decoder expecting text can fail on an already parsed value. Compare prepared, ordinary and raw queries. RC codecs introduce cast and normalization stages. Audit driver overrides before retaining an older workaround.[^1]

## Prove a round trip

#level/mid Encode a value just above the safe integer range. Compare the bound value with the original decimal spelling before decoding it.

> [!example]- Compare your result
> The string should match digit for digit. The printed insert proves only one direction. Test a real read back for each supported driver before shipping.[^1]

## Check yourself

> [!question]- What if toDriver uses Number first?
> Precision can already be lost before serialization.[^1]

> [!question]- Which function runs when sending a custom value to the driver?
> toDriver converts the application value to the agreed wire representation.[^1]

## Related

[[PostgreSQL JSONB and GIN]] · [[_Drizzle ORM|Course map]] · [[Drizzle What Is New]]

[^1]: [[src 2026-12-20 drizzle schema types#Drizzle Custom Types]] · [[PostgreSQL JSONB and GIN]] · [[src 2026-12-20 drizzle releases and lab]].
[^2]: [[src 2026-12-20 drizzle releases and lab]] · [[src 2026-12-20 drizzle schema types]].

> [!lesson-nav] Drizzle ORM · 7 of 37
> [[Drizzle Defaults and Generated Columns|← Previous]] · [[_Drizzle ORM|Topic map]] · [[Drizzle Constraints and Indexes|Next → Drizzle Constraints and Indexes]]
