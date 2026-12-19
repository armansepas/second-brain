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
lessons: ["[[PostgreSQL Explain Analyze and Buffers]]", "[[PostgreSQL Statistics and Selectivity]]"]
questions: 12
---

# PostgreSQL Interview - Plans and Estimates

> [!abstract] Plans and Estimates
> Explain your prediction aloud, then name the assumption that would change your answer. Use the linked Job Board exercise to check it.

> [!ai] Verified on 2026-12-15
> The linked lesson SQL ran on PostgreSQL 19.0. The design questions ask you to reason about changes to those examples.

## Easy

### Q1 · easy · What does the rows estimate describe?

> [!success]- Answer
> Rows emitted by the node per execution. Rows scanned and then filtered can be much larger.
>
> **Learn it** · [[PostgreSQL Explain Analyze and Buffers#Find the first expensive mistake]]

## Medium

### Q2 · medium · What is selectivity? #level/mid

> [!success]- Answer
> The fraction of input rows that pass a condition. The planner uses it to predict result size.
>
> **Learn it** · [[PostgreSQL Statistics and Selectivity#Repair a correlated estimate]]

### Q3 · medium · An inner scan reports three rows and 200 loops. How many rows did it emit overall? #level/mid

> [!success]- Answer
> Approximately 600. The displayed rows are an average per execution and can be rounded.
>
> **Learn it** · [[PostgreSQL Explain Analyze and Buffers#Find the first expensive mistake]]

## Hard

### Q4 · hard · Why did CREATE STATISTICS alone have no effect? #level/senior

> [!success]- Answer
> It declares what to collect. ANALYZE populates the measurements.
>
> **Learn it** · [[PostgreSQL Statistics and Selectivity#Repair a correlated estimate]]

### Q5 · hard · Why can a cheap-looking nested loop dominate latency? #level/senior

> [!success]- Answer
> The inner lookup repeats for each outer row. An underestimated outer input multiplies the actual probe count.
>
> **Learn it** · [[PostgreSQL Explain Analyze and Buffers#Find the first expensive mistake]]

### Q6 · hard · Which statistic targets a bad estimate of distinct company-city groups? #level/senior

> [!success]- Answer
> Multicolumn ndistinct measures joint cardinality for grouping.
>
> **Learn it** · [[PostgreSQL Statistics and Selectivity#Repair a correlated estimate]]

### Q7 · hard · Does shared read prove physical device I/O? #level/senior

> [!success]- Answer
> No. PostgreSQL missed its shared buffers but the operating system may have supplied the block from cache.
>
> **Learn it** · [[PostgreSQL Explain Analyze and Buffers#Find the first expensive mistake]]

### Q8 · hard · Each company posts in a single city. Why might the planner underestimate city 7 inside company 7? #level/senior

> [!success]- Answer
> Multiplying independent probabilities discounts the city a second time even though company already determines it.
>
> **Learn it** · [[PostgreSQL Statistics and Selectivity#Repair a correlated estimate]]

## Expert

### Q9 · expert · Why can adding node times exceed the query duration? #level/senior

> [!success]- Answer
> Parent timing already includes child execution. Repeated and parallel work also complicates elapsed-time arithmetic.
>
> **Learn it** · [[PostgreSQL Explain Analyze and Buffers#Find the first expensive mistake]]

### Q10 · expert · Why can dependencies miss a logically impossible pair? #level/senior

> [!success]- Answer
> They assume compatible predicates. A multivariate MCV list can capture the observed combinations more directly.
>
> **Learn it** · [[PostgreSQL Statistics and Selectivity#Repair a correlated estimate]]

### Q11 · expert · Is wrapping EXPLAIN ANALYZE of an insert in rollback completely harmless? #level/senior

> [!success]- Answer
> The insert runs and may advance sequences even if table changes roll back. Use an isolated fixture.
>
> **Learn it** · [[PostgreSQL Explain Analyze and Buffers#Find the first expensive mistake]]

### Q12 · expert · Will a same-table statistics object fix every join estimate? #level/senior

> [!success]- Answer
> No. Cross-table join selectivity is a separate limitation. Locate the first error and validate the changed estimate.
>
> **Learn it** · [[PostgreSQL Statistics and Selectivity#Repair a correlated estimate]]

## Related

[[_PostgreSQL Interview]]

> [!lesson-nav] PostgreSQL Interview · 3 of 11
> [[PostgreSQL Interview - Contention and Maintenance|← Previous]] · [[_PostgreSQL Interview|Interview map]] · [[PostgreSQL Interview - Access Paths|Next → Access Paths]]
