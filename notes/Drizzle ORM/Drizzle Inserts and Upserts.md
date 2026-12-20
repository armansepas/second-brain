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

# Drizzle Inserts and Upserts

> [!abstract] Let the unique key arbitrate
> A second import proposes ID 7 for the existing Core Rust listing. The business identifies listings by team and title. Decide whether to reject, ignore or merge duplicates.[^1]

## Pattern

Insert one object or an array through values. returning() requests every affected row. Pass a projection to return only what the caller needs. An upsert picks a unique conflict target and an action atomically.[^1]

## Run the example

Use [[Drizzle PostgreSQL Setup]]. Save this as `src/20.ts` and run `npx tsx src/20.ts` from the project root. Run lessons 20–23 once in order on the initial fixture.[^2]

```ts
import { db, pool } from './db.ts'
import { jobs } from './schema.ts'
try {
  // Let the unique key arbitrate.
  console.log(await db.insert(jobs).values({ id: 7, title: 'Rust', teamId: 1 })
    .onConflictDoUpdate({ target: [jobs.teamId, jobs.title], set: { slots: 4 } })
    .returning({ id: jobs.id, slots: jobs.slots }))
} finally { await pool.end() }
```

> [!ai] Verified
> ORM 0.45.4, Kit 0.31.11, TypeScript 7.1.2 and PostgreSQL 19.0. The conflicting proposal returned ID 1 with four slots. It did not create ID 7. Keep this change through lesson 23.[^2]

## Skipped rows

**What comes back when onConflictDoNothing skips a duplicate?**

No inserted row appears in returning. Handle an empty result. Do not assume the existing row is returned. If you need it, decide whether a subsequent read or an actual update has the correct semantics.[^1]

## Conflict target

#level/mid **Can you upsert by title alone in this schema?**

No. The matching unique constraint covers teamId and title. Specify both in target. A collision on an unrelated primary key can still fail. For a partial unique index, targetWhere identifies its predicate. setWhere conditions the update instead.[^1]

## Idempotency

#level/senior **Would adding incoming slots to stored slots be safe on retry?**

No. Replaying an increment applies it again. Replacing slots with the same value is repeatable for that field. Use excluded for proposed values in multirow updates and deduplicate same-target input first. Protect side effects with an operation key when a client cannot tell if commit succeeded.[^1]

## Check the loser

#level/mid Compare the omitted row on DO NOTHING with the projected ID after DO UPDATE.

> [!example]- Compare your result
> The first returns no new ID. The second returns the actual affected key, 1. The proposed key 7 cannot identify the updated row.[^1]

## Check yourself

> [!question]- Would another team with the same title conflict?
> No. The uniqueness rule covers the pair.[^1]

> [!question]- What comes back when onConflictDoNothing skips a duplicate?
> No inserted row appears in returning. Handle an empty result.[^1]

## Related

[[SQL Merge and Upserts]] · [[_Drizzle ORM|Course map]] · [[Drizzle What Is New]]

[^1]: [[src 2026-12-20 drizzle writes#Drizzle Inserts and Upserts]] · [[SQL Merge and Upserts]] · [[src 2026-12-20 drizzle releases and lab]].
[^2]: [[src 2026-12-20 drizzle releases and lab]] · [[src 2026-12-20 drizzle writes]].

> [!lesson-nav] Drizzle ORM · 20 of 37
> [[Drizzle Relational API Migration|← Previous]] · [[_Drizzle ORM|Topic map]] · [[Drizzle Updates and Deletes|Next → Drizzle Updates and Deletes]]
