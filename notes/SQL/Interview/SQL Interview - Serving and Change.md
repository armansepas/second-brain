---
type: interview
status: draft
sources: ["[[src 2026-12-15 sql language and queries]]", "[[src 2026-12-15 postgresql server and operations]]", "[[src 2026-11-29 sql docs]]"]
created: 2026-12-15
updated: 2026-12-15
verified:
review_after: 2027-06-15
generated_by: "gpt-6.3-astra · medium · Codex (T3 Code)"
levels: [junior, mid, senior]
aliases: []
tags: [sql, enriched, interview]
topics: ["[[_SQL]]"]
lessons: ["[[SQL Views and Materialized Views]]", "[[SQL Indexes]]", "[[SQL Transactions and Isolation]]", "[[SQL Migrations]]"]
questions: 12
---

# SQL Interview - Serving and Change

> [!abstract] Serving and Change
> Explain your prediction aloud, then name the assumption that would change your answer. Use the linked Job Board exercise to check it.

> [!ai] Verified on 2026-12-15
> The linked lesson SQL ran on PostgreSQL 19.0. The design questions ask you to reason about changes to those examples.

## Easy

### Q1 · easy · What is stored by a materialized view?

> [!success]- Answer
> The query result persists across reads until refreshed.
>
> **Learn it** · [[SQL Views and Materialized Views#Freshness as an interface]]

### Q2 · easy · When is an included title useful?

> [!success]- Answer
> It can supply output without a separate heap value lookup when visibility permits.
>
> **Learn it** · [[SQL Indexes#Prove an access path pays for itself]]

### Q3 · easy · What is a stale revision miss?

> [!success]- Answer
> The expected row and version no longer match. Re-read before deciding whether to apply the edit.
>
> **Learn it** · [[SQL Transactions and Isolation#Distinguish stale decisions from lost writes]]

## Medium

### Q4 · medium · What makes a backfill restartable? #level/mid

> [!success]- Answer
> A stable key range and a predicate that skips already corrected rows allow safe repetition.
>
> **Learn it** · [[SQL Migrations#Prove the cutover before contraction]]

### Q5 · medium · Why add WITH CHECK OPTION? #level/mid

> [!success]- Answer
> It rejects writes through an updatable view that would disappear behind its predicate.
>
> **Learn it** · [[SQL Views and Materialized Views#Freshness as an interface]]

### Q6 · medium · Why might a tiny feed ignore its matching index? #level/mid

> [!success]- Answer
> Reading a few contiguous pages and sorting can cost less than index traversal.
>
> **Learn it** · [[SQL Indexes#Prove an access path pays for itself]]

## Hard

### Q7 · hard · Why can two successful row checks violate a quota? #level/senior

> [!success]- Answer
> Each writer may change a different row after observing the same earlier total. The invariant spans rows.
>
> **Learn it** · [[SQL Transactions and Isolation#Distinguish stale decisions from lost writes]]

### Q8 · hard · Why check after old writers drain? #level/senior

> [!success]- Answer
> They can create mismatches after a batch passes. Reconcile at the actual switch.
>
> **Learn it** · [[SQL Migrations#Prove the cutover before contraction]]

### Q9 · hard · Will a partial unique index support concurrent refresh? #level/senior

> [!success]- Answer
> No. The qualifying unique index must cover every row and use plain columns.
>
> **Learn it** · [[SQL Views and Materialized Views#Freshness as an interface]]

## Expert

### Q10 · expert · Is a missing leading condition fatal to every B-tree plan? #level/senior

> [!success]- Answer
> No. PostgreSQL can use skip scan for repeated probes when the leading key has few values. Measure the actual access path.
>
> **Learn it** · [[SQL Indexes#Prove an access path pays for itself]]

### Q11 · expert · Which part must be retried after a serialization failure? #level/senior

> [!success]- Answer
> Restart the whole transaction including reads and application decisions. Reusing a stale decision repeats the error.
>
> **Learn it** · [[SQL Transactions and Isolation#Distinguish stale decisions from lost writes]]

### Q12 · expert · When is rolling back a work-mode enum to a remote boolean unsafe? #level/senior

> [!success]- Answer
> A third mode such as hybrid cannot round-trip. Preserve a compatible representation or gate the new value.
>
> **Learn it** · [[SQL Migrations#Prove the cutover before contraction]]

## Related

[[_SQL Interview]]

> [!lesson-nav] SQL Interview · 6 of 6
> [[SQL Interview - Delivery and Writes|← Previous]] · [[_SQL Interview|Interview map]] · [[_PostgreSQL|Next → PostgreSQL]]
