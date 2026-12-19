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
lessons: ["[[PostgreSQL MVCC and Snapshots]]", "[[PostgreSQL Serializable Transactions and Retries]]"]
questions: 12
---

# PostgreSQL Interview - Concurrent Decisions

> [!abstract] Concurrent Decisions
> Explain your prediction aloud, then name the assumption that would change your answer. Use the linked Job Board exercise to check it.

> [!ai] Verified on 2026-12-15
> The linked lesson SQL ran on PostgreSQL 19.0. The design questions ask you to reason about changes to those examples.

## Easy

### Q1 · easy · What does an MVCC snapshot decide?

> [!success]- Answer
> Which versions are visible to a statement. An ordinary reader can see an older committed version while a writer works.
>
> **Learn it** · [[PostgreSQL MVCC and Snapshots#Why a second read changed]]

## Medium

### Q2 · medium · Why can independent row updates violate a shared rule? #level/mid

> [!success]- Answer
> Both decisions can rely on an earlier empty result. Different write targets allow write skew.
>
> **Learn it** · [[PostgreSQL Serializable Transactions and Retries#Prove the invariant under contention]]

### Q3 · medium · Why can two counts in one transaction disagree? #level/mid

> [!success]- Answer
> Read Committed takes a fresh snapshot for each statement, so a commit between them becomes visible.
>
> **Learn it** · [[PostgreSQL MVCC and Snapshots#Why a second read changed]]

## Hard

### Q4 · hard · Which database object prevents two offers per job? #level/senior

> [!success]- Answer
> A unique index on job_id restricted to offer rows. It excludes other states from the uniqueness check.
>
> **Learn it** · [[PostgreSQL Serializable Transactions and Retries#Prove the invariant under contention]]

### Q5 · hard · B committed after A issued BEGIN but before its first Repeatable Read query. Is B visible? #level/senior

> [!success]- Answer
> Yes. The first non-transaction-control statement establishes the snapshot in this example.
>
> **Learn it** · [[PostgreSQL MVCC and Snapshots#Why a second read changed]]

### Q6 · hard · Does a predicate lock block an insert into an empty result? #level/senior

> [!success]- Answer
> PostgreSQL uses these locks to detect dependency conflicts. They do not block the insert like a row lock.
>
> **Learn it** · [[PostgreSQL Serializable Transactions and Retries#Prove the invariant under contention]]

### Q7 · hard · Why did a guarded close wait and then affect zero jobs? #level/senior

> [!success]- Answer
> After waiting for a concurrent updater, Read Committed rechecked the new version. It no longer matched the open-state predicate.
>
> **Learn it** · [[PostgreSQL MVCC and Snapshots#Why a second read changed]]

### Q8 · hard · Why is retrying only the final UPDATE unsafe after 40001? #level/senior

> [!success]- Answer
> The read that justified the change may now have a different answer. Restart the decision from a fresh snapshot.
>
> **Learn it** · [[PostgreSQL Serializable Transactions and Retries#Prove the invariant under contention]]

## Expert

### Q9 · expert · Can a stable report see its own writes? #level/senior

> [!success]- Answer
> Yes. Snapshot stability applies to other transactions. Earlier changes made by the reporting transaction are visible to it.
>
> **Learn it** · [[PostgreSQL MVCC and Snapshots#Why a second read changed]]

### Q10 · expert · When should an offer email be released? #level/senior

> [!success]- Answer
> Only after the successful commit is known. A failed attempt could otherwise produce an email for an offer that never existed.
>
> **Learn it** · [[PostgreSQL Serializable Transactions and Retries#Prove the invariant under contention]]

### Q11 · expert · Why might raising isolation break an edit that previously waited successfully? #level/senior

> [!success]- Answer
> Repeatable Read cannot silently adopt a target version changed since its snapshot. Handle 40001 by reconsidering the transaction.
>
> **Learn it** · [[PostgreSQL MVCC and Snapshots#Why a second read changed]]

### Q12 · expert · Should every 23505 enter the serialization retry loop? #level/senior

> [!success]- Answer
> No. A committed conflicting offer may permanently invalidate the request. Classify the constraint and refresh the business decision.
>
> **Learn it** · [[PostgreSQL Serializable Transactions and Retries#Prove the invariant under contention]]

## Related

[[_PostgreSQL Interview]]

> [!lesson-nav] PostgreSQL Interview · 1 of 11
> [[_PostgreSQL Interview|← Previous]] · [[_PostgreSQL Interview|Interview map]] · [[PostgreSQL Interview - Contention and Maintenance|Next → Contention and Maintenance]]
