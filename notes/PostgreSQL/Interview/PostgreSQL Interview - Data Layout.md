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
lessons: ["[[PostgreSQL Partitioning and Retention]]", "[[PostgreSQL Ranges and Temporal Keys]]"]
questions: 12
---

# PostgreSQL Interview - Data Layout

> [!abstract] Data Layout
> Explain your prediction aloud, then name the assumption that would change your answer. Use the linked Job Board exercise to check it.

> [!ai] Verified on 2026-12-15
> The linked lesson SQL ran on PostgreSQL 19.0. The design questions ask you to reason about changes to those examples.

## Easy

### Q1 · easy · January and February range partitions meet on February 1. Which owns that date?

> [!success]- Answer
> February. RANGE includes the lower bound and excludes the upper bound.
>
> **Learn it** · [[PostgreSQL Partitioning and Retention#Design around the deletion boundary]]

## Medium

### Q2 · medium · Why use half-open booking intervals? #level/mid

> [!success]- Answer
> Adjacent intervals can share a boundary without sharing an instant, so back-to-back bookings are legal.
>
> **Learn it** · [[PostgreSQL Ranges and Temporal Keys#Prove continuous coverage]]

### Q3 · medium · Does partition pruning require an index? #level/mid

> [!success]- Answer
> No. Partition bounds exclude children. An index can still help inside each surviving child.
>
> **Learn it** · [[PostgreSQL Partitioning and Retention#Design around the deletion boundary]]

## Hard

### Q4 · hard · Which operator tests overlap rather than containment? #level/senior

> [!success]- Answer
> The double ampersand operator checks for any common value. Containment asks whether one range includes the other.
>
> **Learn it** · [[PostgreSQL Ranges and Temporal Keys#Prove continuous coverage]]

### Q5 · hard · Why does PRIMARY KEY(id) fail on a date-partitioned parent? #level/senior

> [!success]- Answer
> Separate child indexes cannot prevent the same id appearing in another month. Include the date or enforce identity elsewhere.
>
> **Learn it** · [[PostgreSQL Partitioning and Retention#Design around the deletion boundary]]

### Q6 · hard · What does btree_gist contribute to a temporal key on integer recruiter id and a date range? #level/senior

> [!success]- Answer
> It supplies GiST equality for the integer resource so equality and range overlap can be enforced together.
>
> **Learn it** · [[PostgreSQL Ranges and Temporal Keys#Prove continuous coverage]]

### Q7 · hard · When can execution eliminate more partitions than planning? #level/senior

> [!success]- Answer
> Parameter values can become known only during execution. Inspect subplans removed and actual loops.
>
> **Learn it** · [[PostgreSQL Partitioning and Retention#Design around the deletion boundary]]

### Q8 · hard · Can two parent periods jointly satisfy one temporal foreign key? #level/senior

> [!success]- Answer
> Yes. Matching parent ranges can jointly cover the entire child period without a gap.
>
> **Learn it** · [[PostgreSQL Ranges and Temporal Keys#Prove continuous coverage]]

## Expert

### Q9 · expert · Why can adding a month stall on the default partition? #level/senior

> [!success]- Answer
> PostgreSQL may need to scan it to rule out overlapping rows. A validated excluding constraint can avoid this work.
>
> **Learn it** · [[PostgreSQL Partitioning and Retention#Design around the deletion boundary]]

### Q10 · expert · Why does checking for any parent overlap admit invalid bookings? #level/senior

> [!success]- Answer
> A short overlap can leave part of the requested interval uncovered. PERIOD requires complete coverage.
>
> **Learn it** · [[PostgreSQL Ranges and Temporal Keys#Prove continuous coverage]]

### Q11 · expert · How can a child attach avoid scanning an already loaded month? #level/senior

> [!success]- Answer
> Validate a CHECK proving its exact range beforehand. The attachment still needs locks, so schedule for contention too.
>
> **Learn it** · [[PostgreSQL Partitioning and Retention#Design around the deletion boundary]]

### Q12 · expert · Did PostgreSQL 19 introduce WITHOUT OVERLAPS? #level/senior

> [!success]- Answer
> PostgreSQL 18 introduced temporal constraints. The 19 release added a dedicated documentation section.
>
> **Learn it** · [[PostgreSQL Ranges and Temporal Keys#Prove continuous coverage]]

## Related

[[_PostgreSQL Interview]]

> [!lesson-nav] PostgreSQL Interview · 5 of 11
> [[PostgreSQL Interview - Access Paths|← Previous]] · [[_PostgreSQL Interview|Interview map]] · [[PostgreSQL Interview - Documents and Search|Next → Documents and Search]]
