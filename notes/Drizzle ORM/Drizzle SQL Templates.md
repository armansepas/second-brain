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

# Drizzle SQL Templates

> [!abstract] Bind a title containing an apostrophe
> The search string O’Reilly should travel as data. Keep the SQL grammar fixed and give PostgreSQL the title as a parameter.[^1]

## Pattern

Inside the sql tagged template, a Drizzle column becomes a quoted reference and an ordinary value becomes a bound parameter. The type argument describes the expected result. Use an explicit SQL alias for a computed column reused outside the select.[^1]

## Run the example

Use [[Drizzle PostgreSQL Setup]]. Save this as `src/24.ts` and run `npx tsx src/24.ts` from the project root. Start with the original three jobs.[^2]

```ts
import { db, pool } from './db.ts'
import { jobs } from './schema.ts'
import { sql } from 'drizzle-orm'
try {
  // Bind a title containing an apostrophe.
  const term = "O'Reilly"
  const q = db.select({ upper: sql<string>`upper(${jobs.title})`.as('label') })
    .from(jobs).where(sql`${jobs.title} = ${term}`)
  console.log(q.toSQL(), await q)
} finally { await pool.end() }
```

> [!ai] Verified
> ORM 0.45.4, Kit 0.31.11, TypeScript 7.1.2 and PostgreSQL 19.0. The plan contained $1 and a separate O'Reilly parameter. The fixture matched nothing.[^2]

## Three inputs

**Can the same placeholder stand for a column name or a title?**

No. A placeholder represents a value. Choose columns and directions from a fixed map of allowed expressions. sql.identifier quotes an identifier but does not decide whether the caller should access it. Keep sql.raw for trusted static grammar.[^1]

## Decoding

#level/mid **Does sql<number> convert a count string?**

No. It tells TypeScript an expected type. Use mapWith for runtime conversion or choose a suitable SQL cast. Check driver return types and safe ranges first. A type assertion can hide a mismatch until arithmetic or serialization.[^1]

## Fragments

#level/senior **How do you combine several optional expressions without manually renumbering placeholders?**

Compose tagged fragments using sql.join with a trusted separator or append to sql.empty(). sql.fromList concatenates fragments without a separator. Preserve parameter objects throughout. Branch explicitly when a list is empty so the surrounding SQL is valid.[^1]

## Inspect interpolation

#level/mid Compare the SQL text and parameter array for a plain title and one with an apostrophe.

> [!example]- Compare your result
> The statement shape should remain fixed. A changing SQL string is a reason to inspect interpolation and any raw fragments.[^1]

## Check yourself

> [!question]- What happens if the title contains a quote?
> Its value stays in the parameter list. Do not add SQL quotes around the placeholder.[^1]

> [!question]- Can the same placeholder stand for a column name or a title?
> No. A placeholder represents a value. Choose columns and directions from a fixed map of allowed expressions.[^1]

## Related

[[SQL Types and Expressions]] · [[_Drizzle ORM|Course map]] · [[Drizzle What Is New]]

[^1]: [[src 2026-12-20 drizzle query composition#Drizzle SQL Templates]] · [[SQL Types and Expressions]] · [[src 2026-12-20 drizzle releases and lab]].
[^2]: [[src 2026-12-20 drizzle releases and lab]] · [[src 2026-12-20 drizzle query composition]].

> [!lesson-nav] Drizzle ORM · 24 of 37
> [[Drizzle Bulk Writes|← Previous]] · [[_Drizzle ORM|Topic map]] · [[Drizzle Dynamic Queries|Next → Drizzle Dynamic Queries]]
