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

# Drizzle Transactions

> [!abstract] Claim the last slot
> Two applicants see one opening. Reading the counter in JavaScript and later writing a computed value can acknowledge both. Let the database test and decrement together.[^1]

## Pattern

A transaction commits related writes together or rolls back on failure. Use the callback’s tx throughout. Here the guarded update alone arbitrates inventory. Add an application insert through the same tx to couple both changes.[^1]

```mermaid
flowchart TB
 A["Begin"] --> B["Guarded update"] --> C["Commit or rollback"]
```
*Claim the last slot in the job board exercise.*[^1]

## Run the example

Use [[Drizzle PostgreSQL Setup]]. Save this as `src/22.ts` and run `npx tsx src/22.ts` from the project root. Run lessons 20–23 once in order on the initial fixture.[^2]

```ts
import { db, pool } from './db.ts'
import { jobs } from './schema.ts'
import { sql, eq, gt, and } from 'drizzle-orm'
try {
  // Claim the last slot.
  await db.transaction(async tx => {
    const rows = await tx.update(jobs).set({ slots: sql`${jobs.slots} - 1` })
      .where(and(eq(jobs.id, 1), eq(jobs.open, true), gt(jobs.slots, 0)))
      .returning({ left: jobs.slots })
    if (!rows.length) tx.rollback()
    console.log(rows)
  })
} finally { await pool.end() }
```

## Reproduce the last-slot race

Run this independent experiment with `npx tsx src/race.ts` after restoring the baseline in lesson 23. It sets one slot on the lab row, starts two guarded updates and restores two slots. Expect exactly one returned row.[^2]

> [!example]- src/race.ts
> ```ts
> import { db, pool } from './db.ts'
> import { jobs } from './schema.ts'
> import { and, eq, gt, sql } from 'drizzle-orm'
> import assert from 'node:assert/strict'
> const row = eq(jobs.id, 1)
> try {
>   await db.update(jobs).set({ slots: 1 }).where(row)
>   const claim = () => db.update(jobs)
>     .set({ slots: sql`${jobs.slots} - 1` })
>     .where(and(row, gt(jobs.slots, 0))).returning({ left: jobs.slots })
>   const attempts = await Promise.all([claim(), claim()])
>   console.log(attempts)
>   assert.deepEqual(attempts.flat(), [{ left: 0 }])
> } finally {
>   await db.update(jobs).set({ slots: 2 }).where(row)
>   await pool.end()
> }
> ```

> [!ai] Verified
> ORM 0.45.4, Kit 0.31.11, TypeScript 7.1.2 and PostgreSQL 19.0. After lesson 20 the decrement returned three. In a separate one-slot race only one update returned zero remaining. The other returned no row.[^2]

## Rollback

**Does tx.rollback return a normal empty result?**

It throws a rollback error, causing the transaction to abort unless handled at an appropriate boundary. Returning a value normally can commit earlier writes. Separate expected domain rejection from unexpected database errors in the caller.[^1]

## Savepoints

#level/mid **What does a nested tx.transaction buy you?**

A savepoint lets an inner failure roll back part of the work if the outer code handles it. An inner success is still subject to the outer commit. Do not use a second root connection to simulate nesting.[^1]

## Contention

#level/senior **What should a serializable transaction retry after a serialization failure?**

Repeat the complete decision, including reads, in a new transaction with bounded retries. PostgreSQL options include isolationLevel, accessMode and deferrable. Choose isolation for the invariant. Under read committed a guarded update rechecks a changed row. More complex cross-row rules can require constraints or stronger isolation.[^1]

## Reason about the race

#level/mid Draw both workers testing slots at one. Contrast a separate read and write with the guarded arithmetic update.

> [!example]- Compare your result
> With stale reads both workers could announce success. With the guard only one update returns a row. Give each application an idempotency key to handle client retries.[^1]

## Recover from one rejected edit

#level/senior An ignored duplicate leaves the outer transaction usable. The nested throw rolls back only the attempted rename. The catch recognizes this specific error and rethrows everything else. The outer read must still see Rust.[^1]

Run this independent check on the **original three jobs** after [[Drizzle Bulk Writes#Restore the initial fixture|restoring the fixture]]. Save as `src/proof22.ts` and run `npx tsx src/proof22.ts`. A passing assertion exits silently.[^2]

> [!example]- src/proof22.ts
> ```ts
> import assert from 'node:assert/strict'
> import { and, asc, desc, eq, gt, or, sql } from 'drizzle-orm'
> import { db, pool } from './db.ts'
> import { teams, jobs } from './schema.ts'
>
> try {
>   // A duplicate affects no rows. A failed inner transaction restores the title.
>   await db.transaction(async tx => {
>     const skipped = await tx.insert(jobs).values({ id: 7, teamId: 1, title: 'Rust' })
>       .onConflictDoNothing().returning({ id: jobs.id })
>     assert.deepEqual(skipped, [])
>     const stop = new Error('skip this edit')
>     try {
>       await tx.transaction(async inner => {
>         await inner.update(jobs).set({ title: 'Changed' }).where(eq(jobs.id, 1))
>         throw stop
>       })
>     } catch (error) { if (error !== stop) throw error }
>     const [row] = await tx.select().from(jobs).where(eq(jobs.id, 1))
>     assert.equal(row.title, 'Rust')
>   })
> } finally { await pool.end() }
> ```

## Check yourself

> [!question]- Will the database protect an email sent inside the callback?
> No. External side effects need their own delivery and retry design.[^1]

> [!question]- Does tx.rollback return a normal empty result?
> It throws a rollback error, causing the transaction to abort unless handled at an appropriate boundary.[^1]

## Related

[[SQL Transactions and Isolation]] · [[_Drizzle ORM|Course map]] · [[Drizzle What Is New]]

[^1]: [[src 2026-12-20 drizzle writes#Drizzle Transactions]] · [[SQL Transactions and Isolation]] · [[src 2026-12-20 drizzle releases and lab]].
[^2]: [[src 2026-12-20 drizzle releases and lab]] · [[src 2026-12-20 drizzle writes]].

> [!lesson-nav] Drizzle ORM · 22 of 37
> [[Drizzle Updates and Deletes|← Previous]] · [[_Drizzle ORM|Topic map]] · [[Drizzle Bulk Writes|Next → Drizzle Bulk Writes]]
