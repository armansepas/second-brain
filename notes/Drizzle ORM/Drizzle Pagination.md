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

# Drizzle Pagination

> [!abstract] Continue after the last row
> A recruiter scrolls while listings are arriving. Offset describes a position in a changing list. A cursor describes the last ordering key already seen.[^1]

## Pattern

For ascending unique IDs, request keys greater than the last ID. Combine this boundary with the original filters and order. Fetch one extra row when you need a has-next flag. Use the last displayed row as the next cursor.[^1]

```mermaid
flowchart TB
 A["After ID 1"] --> B["Ascending range"] --> C["IDs 2 and 3"]
```
*Continue after the last row in the job board exercise.*[^1]

## Run the example

Use [[Drizzle PostgreSQL Setup]]. Save this as `src/27.ts` and run `npx tsx src/27.ts` from the project root. Start with the original three jobs.[^2]

```ts
import { db, pool } from './db.ts'
import { jobs } from './schema.ts'
import { eq, gt, and, asc } from 'drizzle-orm'
try {
  // Continue after the last row.
  const after = 1
  console.log(await db.select({ id: jobs.id }).from(jobs)
    .where(and(eq(jobs.teamId, 1), gt(jobs.id, after)))
    .orderBy(asc(jobs.id)).limit(2))
} finally { await pool.end() }
```

> [!ai] Verified
> ORM 0.45.4, Kit 0.31.11, TypeScript 7.1.2 and PostgreSQL 19.0. Starting after ID 1 returned IDs 2 and 3. This feed includes closed jobs.[^2]

## Page numbers

**When is offset a reasonable choice?**

Use ordered limit and offset for shallow numbered pages or a requested jump. Large offsets may discard many rows. Concurrent inserts or deletes before the offset can repeat or skip items.[^1]

## Ties

#level/mid **How do you paginate by descending posted time with duplicate timestamps?**

Order by time then ID descending. Request earlier times or equal time with a smaller ID. Carry both values at database precision. Define null placement and encode the filter context so a cursor cannot silently change scope.[^1]

## Moving keys

#level/senior **Does keyset pagination produce a frozen export?**

No. Updates can move a row across a cursor between requests. Prefer immutable ordering keys. For a consistent export consider a bounded snapshot strategy. Match equality filters and ordering to the index and verify the plan rather than assuming a seek.[^1]

## Watch an offset move

#level/mid Take IDs 1 and 2 as the first page. Delete 1 before requesting the next page of IDs 1, 2 and 3.

> [!example]- Compare your result
> Offset two now skips 3. A cursor after 2 still reaches it. This says nothing about a row whose order key changes while paging.[^1]

## Advance through a tie

#level/senior Ascending order puts QA (1, 2) before Web (1, 3), then Rust (2, 1). A slots-only boundary skips Web. The second condition preserves it. Slots can change during a real search, so use this example to test ties and choose a more stable key for long scans.[^1]

Run this independent check on the **original three jobs** after [[Drizzle Bulk Writes#Restore the initial fixture|restoring the fixture]]. Save as `src/proof27.ts` and run `npx tsx src/proof27.ts`. A passing assertion exits silently.[^2]

> [!example]- src/proof27.ts
> ```ts
> import assert from 'node:assert/strict'
> import { and, asc, desc, eq, gt, or, sql } from 'drizzle-orm'
> import { db, pool } from './db.ts'
> import { teams, jobs } from './schema.ts'
>
> try {
>   // Two jobs have one slot. Start just after QA in ascending (slots, id) order.
>   const cursor = { slots: 1, id: 2 }
>   const page = await db.select({ id: jobs.id }).from(jobs)
>     .where(or(gt(jobs.slots, cursor.slots),
>       and(eq(jobs.slots, cursor.slots), gt(jobs.id, cursor.id))))
>     .orderBy(jobs.slots, jobs.id).limit(2)
>   assert.deepEqual(page, [{ id: 3 }, { id: 1 }])
> } finally { await pool.end() }
> ```

## Check yourself

> [!question]- What comparison follows a descending ID cursor?
> Use less than and keep the descending order.[^1]

> [!question]- When is offset a reasonable choice?
> Use ordered limit and offset for shallow numbered pages or a requested jump.[^1]

## Related

[[SQL Ordering and Pagination]] · [[_Drizzle ORM|Course map]] · [[Drizzle What Is New]]

[^1]: [[src 2026-12-20 drizzle query composition#Drizzle Pagination]] · [[SQL Ordering and Pagination]] · [[src 2026-12-20 drizzle releases and lab]].
[^2]: [[src 2026-12-20 drizzle releases and lab]] · [[src 2026-12-20 drizzle query composition]].

> [!lesson-nav] Drizzle ORM · 27 of 37
> [[Drizzle Prepared Queries|← Previous]] · [[_Drizzle ORM|Topic map]] · [[Drizzle Kit Configuration|Next → Drizzle Kit Configuration]]
