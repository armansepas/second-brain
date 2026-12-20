---
type: concept
status: draft
sources: ["[[src 2026-12-20 drizzle production data]]", "[[src 2026-12-20 drizzle releases and lab]]"]
created: 2026-12-20
updated: 2026-12-20
verified:
review_after: 2027-06-20
generated_by: "gpt-6.3-astra · medium · Codex (T3 Code)"
levels: [junior, mid, senior]
aliases: []
tags: [drizzle, enriched]
---

# Drizzle Deterministic Seeding

> [!abstract] Reproduce a failing dataset
> A random job title breaks a test once and disappears. Replacing randomness with a seeded generator lets you recreate the same input while investigating.[^1]

## Pattern

Call seed with an explicit schema object, count and seed. This script creates a temporary samples table inside a transaction and uses the same tx for generation and reading. PostgreSQL drops it at commit.[^1]

```mermaid
flowchart TB
 A["Seed and version"] --> B["Generator"] --> C["Repeatable fixture"]
```
*Reproduce a failing dataset in the job board exercise.*[^1]

## Run the example

Use [[Drizzle PostgreSQL Setup]]. Save this as `src/33.ts` and run `npx tsx src/33.ts` from the project root. Start with the original three jobs.[^2]

```ts
import { db, pool } from './db.ts'
import { sql, count } from 'drizzle-orm'
import { pgTable, integer, text } from 'drizzle-orm/pg-core'
import { seed } from 'drizzle-seed'
try {
  // Reproduce a failing dataset.
  const samples = pgTable('samples', { id: integer().primaryKey(), label: text() })
  await db.transaction(async tx => {
    await tx.execute(sql`create temporary table samples(id int primary key, label text) on commit drop`)
    await seed(tx, { samples }, { count: 3, seed: 42 })
    console.log(await tx.select().from(samples).orderBy(samples.id))
  })
} finally { await pool.end() }
```

> [!ai] Verified
> ORM 0.45.4, Kit 0.31.11, TypeScript 7.1.2 and PostgreSQL 19.0. Seed 42 produced three rows with IDs 1, 2 and 3. This uses drizzle-seed 0.3.1 and a temporary table. No shared data was reset.[^2]

## Refinements

**How would you generate many jobs for a few teams?**

Use refine to override counts and columns and with to set child multiplicity along known references. Pick generators for constrained IDs, title vocabulary and realistic date ranges. Weighted choices can model skew. Use explicit examples for rare edge cases instead of relying on chance.[^1]

## Missing parents

#level/mid **Why might seeding a subset of tables fail?**

A required reference may point to a parent omitted from the supplied schema. Include the parent or supply known valid keys. Check unique value capacity and composite uniqueness separately. Verify the generated graph with queries.[^1]

## Reset scope

#level/senior **Can a test reset safely target one table in a shared database?**

Do not assume that. PostgreSQL reset operations can cascade through references. Use an isolated database, inspect dependencies and separate destructive setup from normal app execution. Record generator version and options with the failing fixture.[^1]

## Compare seeds

#level/mid Run the temporary-table exercise twice. Save ordered output and compare, then change only the seed.

> [!example]- Compare your result
> The original seed and environment should reproduce the fixture. A different seed may change generated labels but must still satisfy the declared keys.[^1]

## Check yourself

> [!question]- Is seed 42 alone enough to reproduce a test after an upgrade?
> No. Preserve generator version, schema, configuration and package versions too.[^1]

> [!question]- How would you generate many jobs for a few teams?
> Use refine to override counts and columns and with to set child multiplicity along known references.[^1]

## Related

[[SQL Constraints]] · [[_Drizzle ORM|Course map]] · [[Drizzle What Is New]]

[^1]: [[src 2026-12-20 drizzle production data#Drizzle Deterministic Seeding]] · [[SQL Constraints]] · [[src 2026-12-20 drizzle releases and lab]].
[^2]: [[src 2026-12-20 drizzle releases and lab]] · [[src 2026-12-20 drizzle production data]].

> [!lesson-nav] Drizzle ORM · 33 of 37
> [[Drizzle Studio and Schema Checks|← Previous]] · [[_Drizzle ORM|Topic map]] · [[Drizzle Runtime Validation|Next → Drizzle Runtime Validation]]
