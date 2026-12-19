---
type: interview
status: draft
sources: ["[[src 2026-12-15 postgresql server and operations]]", "[[src 2026-12-15 sql language and queries]]"]
created: 2026-12-15
updated: 2026-12-15
verified:
review_after: 2027-06-15
generated_by: "gpt-6.3-astra · medium · Codex (T3 Code)"
levels: [junior, mid, senior]
aliases: []
tags: [postgresql, enriched, interview]
topics: ["[[_PostgreSQL]]"]
lessons: ["[[PostgreSQL Locks and Deadlocks]]", "[[PostgreSQL Vacuum and Freezing]]"]
questions: 12
---

# PostgreSQL Interview - Contention and Maintenance

> [!abstract] Contention and Maintenance
> Explain your prediction aloud, then name the assumption that would change your answer. Use the linked Job Board exercise to check it.

> [!ai] Verified on 2026-12-15
> The linked lesson SQL ran on PostgreSQL 19.0. The design questions ask you to reason about changes to those examples.

## Easy

### Q1 · easy · What distinguishes a deadlock from a long wait?

> [!success]- Answer
> A deadlock contains a dependency cycle. An ordinary wait can finish when the holder releases its lock.
>
> **Learn it** · [[PostgreSQL Locks and Deadlocks#Trace a blocked writer]]

## Medium

### Q2 · medium · Why did disk usage stay high after a purge and vacuum? #level/mid

> [!success]- Answer
> Plain vacuum normally retains reusable pages inside the relation. A rewrite has different locking and space costs.
>
> **Learn it** · [[PostgreSQL Vacuum and Freezing#Explain growth after a purge]]

### Q3 · medium · Which row mode lets a foreign-key key-share check proceed during a non-key edit? #level/mid

> [!success]- Answer
> FOR NO KEY UPDATE remains compatible with FOR KEY SHARE while excluding competing writers.
>
> **Learn it** · [[PostgreSQL Locks and Deadlocks#Trace a blocked writer]]

## Hard

### Q4 · hard · Which process updates the distribution used by the planner? #level/senior

> [!success]- Answer
> ANALYZE samples data. VACUUM can be combined with ANALYZE but reclaiming dead versions alone is a different task.
>
> **Learn it** · [[PostgreSQL Vacuum and Freezing#Explain growth after a purge]]

### Q5 · hard · How do two workers editing jobs 7 and 8 avoid opposite-order deadlocks? #level/senior

> [!success]- Answer
> Acquire both rows in the same stable order and take the required mode first. Retry an aborted unit after 40P01.
>
> **Learn it** · [[PostgreSQL Locks and Deadlocks#Trace a blocked writer]]

### Q6 · hard · Why can a mostly idle reporting session slow cleanup? #level/senior

> [!success]- Answer
> A retained snapshot can still need old versions. Check backend_xmin and transaction age before tuning workers.
>
> **Learn it** · [[PostgreSQL Vacuum and Freezing#Explain growth after a purge]]

### Q7 · hard · Why can a locked absence still race? #level/senior

> [!success]- Answer
> An empty SELECT FOR UPDATE locks no qualifying row. Serialize on a parent or enforce a unique constraint.
>
> **Learn it** · [[PostgreSQL Locks and Deadlocks#Trace a blocked writer]]

### Q8 · hard · Why monitor a quiet table with almost no deletes? #level/senior

> [!success]- Answer
> Old transaction IDs still require freezing to prevent wraparound even when dead-row estimates are small.
>
> **Learn it** · [[PostgreSQL Vacuum and Freezing#Explain growth after a purge]]

## Expert

### Q9 · expert · Why did rollback fail to release an advisory lock in a pool? #level/senior

> [!success]- Answer
> Session advisory locks survive transaction rollback. Use transaction-scoped locks or explicitly balance lock and unlock calls on that same backend.
>
> **Learn it** · [[PostgreSQL Locks and Deadlocks#Trace a blocked writer]]

### Q10 · expert · Can more workers fix a blocked cleanup horizon? #level/senior

> [!success]- Answer
> No. They can process eligible work faster but cannot discard versions a snapshot still needs.
>
> **Learn it** · [[PostgreSQL Vacuum and Freezing#Explain growth after a purge]]

### Q11 · expert · Does an empty tuple-lock list disprove a blocked update? #level/senior

> [!success]- Answer
> No. Granted row locks are normally stored on disk. Look at the waiter's blockers and transaction-id waits.
>
> **Learn it** · [[PostgreSQL Locks and Deadlocks#Trace a blocked writer]]

### Q12 · expert · Why did an index-only plan regress during heavy editing? #level/senior

> [!success]- Answer
> Changes clear visibility information. Until vacuum can mark pages all-visible, the executor must check heap tuples.
>
> **Learn it** · [[PostgreSQL Vacuum and Freezing#Explain growth after a purge]]

## Related

[[_PostgreSQL Interview]]

> [!lesson-nav] PostgreSQL Interview · 2 of 11
> [[PostgreSQL Interview - Concurrent Decisions|← Previous]] · [[_PostgreSQL Interview|Interview map]] · [[PostgreSQL Interview - Plans and Estimates|Next → Plans and Estimates]]
