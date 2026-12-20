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

# Drizzle Updates and Deletes

> [!abstract] Close once and report what changed
> Two moderators close Web from stale screens. Return the job ID only to the request that actually changed open to false.[^1]

## Pattern

Use update(table).set(patch).where(scope).returning(projection). A delete has no set step. Both can affect every row when the predicate is omitted. Keep scope mandatory and pass only editable fields.[^1]

## Run the example

Use [[Drizzle PostgreSQL Setup]]. Save this as `src/21.ts` and run `npx tsx src/21.ts` from the project root. Run lessons 20–23 once in order on the initial fixture.[^2]

```ts
import { db, pool } from './db.ts'
import { jobs } from './schema.ts'
import { eq, and } from 'drizzle-orm'
try {
  // Close once and report what changed.
  console.log(await db.update(jobs).set({ open: false })
    .where(and(eq(jobs.id, 3), eq(jobs.open, true))).returning({ id: jobs.id }))
  console.log(await db.delete(jobs).where(eq(jobs.id, 999)).returning())
} finally { await pool.end() }
```

> [!ai] Verified
> ORM 0.45.4, Kit 0.31.11, TypeScript 7.1.2 and PostgreSQL 19.0. The update returned ID 3. Deleting missing ID 999 returned an empty array. Continue with the modified fixture.[^2]

## Patch semantics

**Does an undefined field erase the stored value?**

Drizzle ignores undefined in a set object. An explicit null asks SQL to store null. Check column nullability and reject an empty patch before sending it. The open column cannot store null.[^1]

## Lost edits

#level/mid **How do you stop an outdated edit overwriting a newer version?**

Add the expected version to the update predicate and advance it in the same statement. An empty returning result signals that the full predicate failed. Missing, unauthorized and stale rows can all yield zero matches. Choose a disclosure policy before diagnosing further.[^1]

## Destructive scope

#level/senior **How can a bulk delete avoid removing every job if filters vanish?**

Require a trusted team scope and reject missing selection criteria. Use a bounded primary-key selection for chunks. A count preview is useful but can change before deletion. Keep the final scope in the mutation. Review cascades and record returned keys when reconciliation matters.[^1]

## Guard the close

#level/mid Run the same close a second time. Then try a missing ID. Compare the two empty results.

> [!example]- Compare your result
> The mutation cannot tell already-closed and missing apart. Only add a second read if authorization and the API contract allow revealing that distinction.[^1]

## Check yourself

> [!question]- What does a second close return?
> No rows because open is already false.[^1]

> [!question]- Does an undefined field erase the stored value?
> Drizzle ignores undefined in a set object. An explicit null asks SQL to store null.[^1]

## Related

[[SQL Data Modification]] · [[_Drizzle ORM|Course map]] · [[Drizzle What Is New]]

[^1]: [[src 2026-12-20 drizzle writes#Drizzle Updates and Deletes]] · [[SQL Data Modification]] · [[src 2026-12-20 drizzle releases and lab]].
[^2]: [[src 2026-12-20 drizzle releases and lab]] · [[src 2026-12-20 drizzle writes]].

> [!lesson-nav] Drizzle ORM · 21 of 37
> [[Drizzle Inserts and Upserts|← Previous]] · [[_Drizzle ORM|Topic map]] · [[Drizzle Transactions|Next → Drizzle Transactions]]
