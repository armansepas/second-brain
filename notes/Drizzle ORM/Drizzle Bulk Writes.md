---
type: concept
status: draft
sources: ["[[src 2026-12-20 drizzle writes]]", "[[src 2026-12-20 drizzle releases and lab]]"]
created: 2026-12-20
updated: 2026-12-20
verified:
review_after: 2027-06-20
generated_by: "gpt-6.3-astra · medium · Codex (T3 Code)"
levels: [junior, mid, senior]
aliases: []
tags: [drizzle, enriched]
---

# Drizzle Bulk Writes

> [!abstract] Import a batch without losing track
> Design wants two new roles. Sending one INSERT per title wastes round trips. A huge import, though, can exceed parameter or memory limits.[^1]

## Pattern

For a modest batch use values(rows). For heterogeneous updates use a parameterized CASE keyed by ID with a restricting WHERE, or stage input and join it to the target. The preview bulk helpers and native driver batching are separate APIs.[^1]

## Run the example

Use [[Drizzle PostgreSQL Setup]]. Save this as `src/23.ts` and run `npx tsx src/23.ts` from the project root. Run lessons 20–23 once in order on the initial fixture.[^2]

```ts
import { db, pool } from './db.ts'
import { jobs } from './schema.ts'
try {
  // Import a batch without losing track.
  const rows = ['Ops', 'DB'].map((title, i) => ({ id: 8 + i, title, teamId: 2 }))
  console.log(await db.insert(jobs).values(rows).returning({ id: jobs.id }))
} finally { await pool.end() }
```

## Restore the initial fixture

After lessons 20–23, run `npx tsx src/restore.ts` only on this lab. It removes the two added jobs and restores slots and visibility.[^2]

> [!example]- src/restore.ts
> ```ts
> import { db, pool } from './db.ts'
> import { jobs } from './schema.ts'
> import { eq, inArray } from 'drizzle-orm'
> try {
>   await db.transaction(async tx => {
>     await tx.delete(jobs).where(inArray(jobs.id, [8, 9]))
>     await tx.update(jobs).set({ slots: 2 }).where(eq(jobs.id, 1))
>     await tx.update(jobs).set({ open: true }).where(eq(jobs.id, 3))
>   })
> } finally { await pool.end() }
> ```

> [!ai] Verified
> ORM 0.45.4, Kit 0.31.11, TypeScript 7.1.2 and PostgreSQL 19.0. The insert returned IDs 8 and 9. Run the restore script below before later units.[^2]

## Many rows

**Does inserting two rows require two network requests?**

A single values array builds one multirow INSERT. Do not confuse a multirow statement with a driver batch of independent statements. Check adapter support before using a batch interface.[^1]

## Chunk policy

#level/mid **What determines the number of rows per chunk?**

Count bound fields per row and measure payload size, latency, memory and lock duration. Wrapping chunks in one transaction gives all-or-nothing behavior but holds resources longer. Separate commits need checkpoints and repeatable keys.[^1]

## Partial completion

#level/senior **An import disconnected after chunk eight. Is it safe to resume at nine?**

Only with durable proof that eight committed. The response can be lost after commit. Record a chunk marker atomically with its writes or reconcile unique keys. The preview bulkInsert and bulkUpdate helpers have their own chunk and transaction policies. Verify cancellation and rollback before relying on them.[^1]

## Estimate batch size

#level/mid Estimate parameters for 500 rows with three supplied fields each. Then add a fourth supplied field.

> [!example]- Compare your result
> Roughly 1500 becomes 2000. Inspect the actual statement because defaults and SQL expressions may contribute different parameter counts.[^1]

## Check yourself

> [!question]- Will empty input produce a useful insert?
> Short-circuit it. There are no VALUES tuples to send.[^1]

> [!question]- Does inserting two rows require two network requests?
> A single values array builds one multirow INSERT.[^1]

## Related

[[SQL Data Modification]] · [[_Drizzle ORM|Course map]] · [[Drizzle What Is New]]

[^1]: [[src 2026-12-20 drizzle writes#Drizzle Bulk Writes]] · [[SQL Data Modification]] · [[src 2026-12-20 drizzle releases and lab]].
[^2]: [[src 2026-12-20 drizzle releases and lab]] · [[src 2026-12-20 drizzle writes]].

> [!lesson-nav] Drizzle ORM · 23 of 37
> [[Drizzle Transactions|← Previous]] · [[_Drizzle ORM|Topic map]] · [[Drizzle SQL Templates|Next → Drizzle SQL Templates]]
