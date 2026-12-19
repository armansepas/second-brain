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
lessons: ["[[SQL Ordering and Pagination]]", "[[SQL Data Modification]]", "[[SQL Merge and Upserts]]"]
questions: 12
---

# SQL Interview - Delivery and Writes

> [!abstract] Delivery and Writes
> Explain your prediction aloud, then name the assumption that would change your answer. Use the linked Job Board exercise to check it.

> [!ai] Verified on 2026-12-15
> The linked lesson SQL ran on PostgreSQL 19.0. The design questions ask you to reason about changes to those examples.

## Easy

### Q1 · easy · Why order by id after score?

> [!success]- Answer
> It gives tied jobs unique positions so a page boundary is unambiguous.
>
> **Learn it** · [[SQL Ordering and Pagination#Continue from the last tuple]]

### Q2 · easy · How can the caller see which jobs changed?

> [!success]- Answer
> RETURNING emits affected rows from the statement, avoiding a later read of potentially changed data.
>
> **Learn it** · [[SQL Data Modification#Change only the intended state]]

### Q3 · easy · In ON CONFLICT DO UPDATE, what does excluded.title denote?

> [!success]- Answer
> The proposed incoming value for the insert. The target table holds the existing value.
>
> **Learn it** · [[SQL Merge and Upserts#Choose the conflict contract]]

## Medium

### Q4 · medium · Scores and ids both sort descending. Which of (9,5), (9,3) and (8,6) follow (9,4)? #level/mid

> [!success]- Answer
> Job 3 has the same score and a smaller id. Job 6 has a lower score.
>
> **Learn it** · [[SQL Ordering and Pagination#Continue from the last tuple]]

### Q5 · medium · Does zero affected rows prove a job is absent? #level/mid

> [!success]- Answer
> The job might exist in the wrong state. The predicate tests both properties.
>
> **Learn it** · [[SQL Data Modification#Change only the intended state]]

### Q6 · medium · Which MERGE action wins if two WHEN conditions match? #level/mid

> [!success]- Answer
> The first applicable clause executes. Put narrow cases before broad fallbacks.
>
> **Learn it** · [[SQL Merge and Upserts#Choose the conflict contract]]

## Hard

### Q7 · hard · How does a descending score cursor change when its id tie-breaker sorts ascending? #level/senior

> [!success]- Answer
> Continue with lower score or equal score and larger id. A single all-descending tuple comparison is wrong.
>
> **Learn it** · [[SQL Ordering and Pagination#Continue from the last tuple]]

### Q8 · hard · Why is UPDATE FROM risky with duplicate source keys? #level/senior

> [!success]- Answer
> Only one joined source row drives a given update and the choice is unpredictable. Enforce uniqueness or select a winner first.
>
> **Learn it** · [[SQL Data Modification#Change only the intended state]]

### Q9 · hard · Why avoid deletion by source absence on a delta feed? #level/senior

> [!success]- Answer
> Absence means unchanged as often as removed. Reconcile deletions only for an authoritative complete scope.
>
> **Learn it** · [[SQL Merge and Upserts#Choose the conflict contract]]

## Expert

### Q10 · expert · Can a cursor guarantee an exactly-once export while scores change? #level/senior

> [!success]- Answer
> Rows can move across the cursor. Use a stable snapshot or materialized export membership for that contract.
>
> **Learn it** · [[SQL Ordering and Pagination#Continue from the last tuple]]

### Q11 · expert · How can replacing a join with a scalar assignment erase values? #level/senior

> [!success]- Answer
> No matching scalar row produces NULL. An unmatched inner FROM join would leave the target untouched.
>
> **Learn it** · [[SQL Data Modification#Change only the intended state]]

### Q12 · expert · Can MERGE replace a hot-key atomic upsert? #level/senior

> [!success]- Answer
> Concurrent insertion can cause a uniqueness error in MERGE. Use ON CONFLICT DO UPDATE with the matching unique arbiter for that contract.
>
> **Learn it** · [[SQL Merge and Upserts#Choose the conflict contract]]

## Related

[[_SQL Interview]]

> [!lesson-nav] SQL Interview · 5 of 6
> [[SQL Interview - Reporting|← Previous]] · [[_SQL Interview|Interview map]] · [[SQL Interview - Serving and Change|Next → Serving and Change]]
