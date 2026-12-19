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
lessons: ["[[SQL Aggregation]]", "[[SQL Subqueries and CTEs]]", "[[SQL Window Functions]]"]
questions: 12
---

# SQL Interview - Reporting

> [!abstract] Reporting
> Explain your prediction aloud, then name the assumption that would change your answer. Use the linked Job Board exercise to check it.

> [!ai] Verified on 2026-12-15
> The linked lesson SQL ran on PostgreSQL 19.0. The design questions ask you to reason about changes to those examples.

## Easy

### Q1 · easy · Which grouping set represents a grand total?

> [!success]- Answer
> The empty set (). It treats the complete input as one group.
>
> **Learn it** · [[SQL Aggregation#Subtotal rows and real nulls]]

### Q2 · easy · What starts a recursive query?

> [!success]- Answer
> The nonrecursive seed supplies initial rows for the recursive term.
>
> **Learn it** · [[SQL Subqueries and CTEs#Terminate a cyclic traversal]]

### Q3 · easy · How many rows does a window remove?

> [!success]- Answer
> None on its own. Each input row receives a result.
>
> **Learn it** · [[SQL Window Functions#Partition order and frame]]

## Medium

### Q4 · medium · Why does a NULL label fail to identify subtotals? #level/mid

> [!success]- Answer
> Source rows can also contain NULL. GROUPING distinguishes omitted keys.
>
> **Learn it** · [[SQL Aggregation#Subtotal rows and real nulls]]

### Q5 · medium · A recursive result includes id and increasing depth. Why did UNION fail to stop a two-person loop? #level/mid

> [!success]- Answer
> Changing depth makes each entire output tuple distinct.
>
> **Learn it** · [[SQL Subqueries and CTEs#Terminate a cyclic traversal]]

### Q6 · medium · What ranks follow two tied first places? #level/mid

> [!success]- Answer
> RANK assigns 3 next. DENSE_RANK assigns 2 because only one distinct peer group precedes it.
>
> **Learn it** · [[SQL Window Functions#Partition order and frame]]

## Hard

### Q7 · hard · What does CUBE add over ROLLUP for company and status? #level/senior

> [!success]- Answer
> It adds the status-only grouping, which is not a prefix of that order.
>
> **Learn it** · [[SQL Aggregation#Subtotal rows and real nulls]]

### Q8 · hard · Does CYCLE hide the row that closes the loop? #level/senior

> [!success]- Answer
> It emits the marked row and prevents further expansion from it. Filter the marker to hide it.
>
> **Learn it** · [[SQL Subqueries and CTEs#Terminate a cyclic traversal]]

### Q9 · hard · For salaries 10, 10, 20, why does SUM(pay) OVER (ORDER BY pay) start at 20? #level/senior

> [!success]- Answer
> The default ordered frame extends through the current row’s last peer. Both tens contribute.
>
> **Learn it** · [[SQL Window Functions#Partition order and frame]]

## Expert

### Q10 · expert · Why do company counts plus a grand total sum to six for three jobs? #level/senior

> [!success]- Answer
> Detail counts and the total both represent all jobs. Select one grain before aggregating again.
>
> **Learn it** · [[SQL Aggregation#Subtotal rows and real nulls]]

### Q11 · expert · Does a cycle guard produce one row per reachable person? #level/senior

> [!success]- Answer
> It tracks repetition on a path. Independent paths can reach the same person, so deduplicate separately when that is the requested grain.
>
> **Learn it** · [[SQL Subqueries and CTEs#Terminate a cyclic traversal]]

### Q12 · expert · How can a deterministic tie-breaker spoil a salary rank? #level/senior

> [!success]- Answer
> Adding id makes tied salaries distinct peers. Use separate window orders for salary rank and deterministic row numbering.
>
> **Learn it** · [[SQL Window Functions#Partition order and frame]]

## Related

[[_SQL Interview]]

> [!lesson-nav] SQL Interview · 4 of 6
> [[SQL Interview - Expressions and Sets|← Previous]] · [[_SQL Interview|Interview map]] · [[SQL Interview - Delivery and Writes|Next → Delivery and Writes]]
