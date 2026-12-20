---
type: interview
status: draft
sources: ["[[src 2026-12-20 drizzle writes]]", "[[src 2026-12-20 drizzle releases and lab]]"]
created: 2026-12-20
updated: 2026-12-20
verified:
review_after: 2027-06-20
generated_by: "gpt-6.3-astra · medium · Codex (T3 Code)"
levels: [junior, mid, senior]
aliases: []
tags: [drizzle, enriched, interview]
topics: ["[[_Drizzle ORM]]"]
lessons: ["[[Drizzle Inserts and Upserts]]", "[[Drizzle Updates and Deletes]]", "[[Drizzle Transactions]]", "[[Drizzle Bulk Writes]]"]
questions: 12
---

# Drizzle ORM Interview - Writes

> [!abstract] Writes on the job board
> Start with [[Drizzle Inserts and Upserts]] · [[Drizzle Updates and Deletes]] · [[Drizzle Transactions]] · [[Drizzle Bulk Writes]]. Answer aloud, then open the explanation and retry the linked example.

> [!tip] Assume the initial fixture unless the question changes it
> Core owns Rust (open, two slots), QA (closed) and Web (open). Design has no jobs. Stable means ORM 0.45.4 and Kit 0.31.11 with node-postgres. Preview means 1.0.0-rc.6.

> [!ai] Verified
> Questions refer to the linked lessons and their checks on PostgreSQL 19.0 and TypeScript 7.1.2. Hosted services, deployment choices and workload estimates are discussion cases.

## Easy

### Q1 · easy · What comes back when onConflictDoNothing skips a duplicate?

> [!success]- Answer
> **Short answer** — No inserted row appears in returning. Handle an empty result.
>
> **Why** — Do not assume the existing row is returned. If you need it, decide whether a subsequent read or an actual update has the correct semantics.
>
> **Learn it** — [[Drizzle Inserts and Upserts#Skipped rows]]

### Q2 · easy · Does an undefined field erase the stored value?

> [!success]- Answer
> **Short answer** — Drizzle ignores undefined in a set object. An explicit null asks SQL to store null.
>
> **Why** — Check column nullability and reject an empty patch before sending it. The open column cannot store null.
>
> **Learn it** — [[Drizzle Updates and Deletes#Patch semantics]]

### Q3 · easy · Does tx.rollback return a normal empty result?

> [!success]- Answer
> **Short answer** — It throws a rollback error, causing the transaction to abort unless handled at an appropriate boundary.
>
> **Why** — Returning a value normally can commit earlier writes. Separate expected domain rejection from unexpected database errors in the caller.
>
> **Learn it** — [[Drizzle Transactions#Rollback]]

## Medium

### Q4 · medium · Does inserting two rows require two network requests? #level/mid

> [!success]- Answer
> **Short answer** — A single values array builds one multirow INSERT.
>
> **Why** — Do not confuse a multirow statement with a driver batch of independent statements. Check adapter support before using a batch interface.
>
> **Learn it** — [[Drizzle Bulk Writes#Many rows]]

### Q5 · medium · Can you upsert by title alone in this schema? #level/mid

> [!success]- Answer
> **Short answer** — No. The matching unique constraint covers teamId and title. Specify both in target.
>
> **Why** — A collision on an unrelated primary key can still fail. For a partial unique index, targetWhere identifies its predicate. setWhere conditions the update instead.
>
> **Learn it** — [[Drizzle Inserts and Upserts#Conflict target]]

### Q6 · medium · How do you stop an outdated edit overwriting a newer version? #level/mid

> [!success]- Answer
> **Short answer** — Add the expected version to the update predicate and advance it in the same statement.
>
> **Why** — An empty returning result signals that the full predicate failed. Missing, unauthorized and stale rows can all yield zero matches. Choose a disclosure policy before diagnosing further.
>
> **Learn it** — [[Drizzle Updates and Deletes#Lost edits]]

## Hard

### Q7 · hard · What does a nested tx.transaction buy you? #level/senior

> [!success]- Answer
> **Short answer** — A savepoint lets an inner failure roll back part of the work if the outer code handles it.
>
> **Why** — An inner success is still subject to the outer commit. Do not use a second root connection to simulate nesting.
>
> **Learn it** — [[Drizzle Transactions#Savepoints]]

### Q8 · hard · What determines the number of rows per chunk? #level/senior

> [!success]- Answer
> **Short answer** — Count bound fields per row and measure payload size, latency, memory and lock duration.
>
> **Why** — Wrapping chunks in one transaction gives all-or-nothing behavior but holds resources longer. Separate commits need checkpoints and repeatable keys.
>
> **Learn it** — [[Drizzle Bulk Writes#Chunk policy]]

### Q9 · hard · Would adding incoming slots to stored slots be safe on retry? #level/senior

> [!success]- Answer
> **Short answer** — No. Replaying an increment applies it again. Replacing slots with the same value is repeatable for that field.
>
> **Why** — Use excluded for proposed values in multirow updates and deduplicate same-target input first. Protect side effects with an operation key when a client cannot tell if commit succeeded.
>
> **Learn it** — [[Drizzle Inserts and Upserts#Idempotency]]

## Expert

### Q10 · expert · How can a bulk delete avoid removing every job if filters vanish? #level/senior

> [!success]- Answer
> **Short answer** — Require a trusted team scope and reject missing selection criteria. Use a bounded primary-key selection for chunks.
>
> **Why** — A count preview is useful but can change before deletion. Keep the final scope in the mutation. Review cascades and record returned keys when reconciliation matters.
>
> **Learn it** — [[Drizzle Updates and Deletes#Destructive scope]]

### Q11 · expert · What should a serializable transaction retry after a serialization failure? #level/senior

> [!success]- Answer
> **Short answer** — Repeat the complete decision, including reads, in a new transaction with bounded retries.
>
> **Why** — PostgreSQL options include isolationLevel, accessMode and deferrable. Choose isolation for the invariant. Under read committed a guarded update rechecks a changed row. More complex cross-row rules can require constraints or stronger isolation.
>
> **Learn it** — [[Drizzle Transactions#Contention]]

### Q12 · expert · An import disconnected after chunk eight. Is it safe to resume at nine? #level/senior

> [!success]- Answer
> **Short answer** — Only with durable proof that eight committed. The response can be lost after commit.
>
> **Why** — Record a chunk marker atomically with its writes or reconcile unique keys. The preview bulkInsert and bulkUpdate helpers have their own chunk and transaction policies. Verify cancellation and rollback before relying on them.
>
> **Learn it** — [[Drizzle Bulk Writes#Partial completion]]

> [!lesson-nav] Drizzle ORM Interview · 7 of 11
> [[Drizzle ORM Interview - Relations|← Previous]] · [[_Drizzle ORM Interview|Interview map]] · [[Drizzle ORM Interview - Query Composition|Next → Query Composition]]
