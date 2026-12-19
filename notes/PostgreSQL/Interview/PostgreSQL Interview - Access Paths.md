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
lessons: ["[[PostgreSQL Index Methods and Visibility]]", "[[PostgreSQL Prepared Plans]]"]
questions: 12
---

# PostgreSQL Interview - Access Paths

> [!abstract] Access Paths
> Explain your prediction aloud, then name the assumption that would change your answer. Use the linked Job Board exercise to check it.

> [!ai] Verified on 2026-12-15
> The linked lesson SQL ran on PostgreSQL 19.0. The design questions ask you to reason about changes to those examples.

## Easy

### Q1 · easy · Which method naturally serves an ordered job feed?

> [!success]- Answer
> B-tree can provide sorted output and stop when LIMIT is satisfied.
>
> **Learn it** · [[PostgreSQL Index Methods and Visibility#Match the operator before the column]]

## Medium

### Q2 · medium · What planning work does a generic plan save? #level/mid

> [!success]- Answer
> One plan can be reused for different parameter values instead of planning every execution.
>
> **Learn it** · [[PostgreSQL Prepared Plans#Reproduce parameter-sensitive latency]]

### Q3 · medium · When is BRIN attractive for application dates? #level/mid

> [!success]- Answer
> Very large tables with physical order correlated to time let compact summaries skip many block ranges.
>
> **Learn it** · [[PostgreSQL Index Methods and Visibility#Match the operator before the column]]

## Hard

### Q4 · hard · Why might the sixth execution differ from the first five? #level/senior

> [!success]- Answer
> Auto mode can compare a generic alternative after its initial custom samples. A switch is conditional.
>
> **Learn it** · [[PostgreSQL Prepared Plans#Reproduce parameter-sensitive latency]]

### Q5 · hard · Why keep title in INCLUDE instead of the unique key? #level/senior

> [!success]- Answer
> It supplies output without participating in comparison or uniqueness. The extra storage and update work still count.
>
> **Learn it** · [[PostgreSQL Index Methods and Visibility#Match the operator before the column]]

### Q6 · hard · How would you isolate a plan-cache regression? #level/senior

> [!success]- Answer
> Use the same backend, data and parameters. Compare EXPLAIN EXECUTE under locally forced custom and generic modes.
>
> **Learn it** · [[PostgreSQL Prepared Plans#Reproduce parameter-sensitive latency]]

### Q7 · hard · Which methods fit document membership and range overlap respectively? #level/senior

> [!success]- Answer
> GIN indexes components for membership. GiST supports range overlap through an appropriate operator class.
>
> **Learn it** · [[PostgreSQL Index Methods and Visibility#Match the operator before the column]]

### Q8 · hard · Why can a bound state prevent a partial-index scan? #level/senior

> [!success]- Answer
> The generic plan must work for every state and cannot prove that every call implies the index predicate.
>
> **Learn it** · [[PostgreSQL Prepared Plans#Reproduce parameter-sensitive latency]]

## Expert

### Q9 · expert · Why might a fully covered query still visit the heap? #level/senior

> [!success]- Answer
> Without an all-visible bit the executor must verify visibility against the heap even if values are in the index.
>
> **Learn it** · [[PostgreSQL Index Methods and Visibility#Match the operator before the column]]

### Q10 · expert · How can the open feed retain parameter binding and index eligibility? #level/senior

> [!success]- Answer
> Keep the fixed open predicate in the statement and bind variable inputs such as company id.
>
> **Learn it** · [[PostgreSQL Prepared Plans#Reproduce parameter-sensitive latency]]

### Q11 · expert · Why is GIN a poor way to return an entire document without heap access? #level/senior

> [!success]- Answer
> Its entries normally describe components. They cannot reconstruct the complete original datum required for an index-only result.
>
> **Learn it** · [[PostgreSQL Index Methods and Visibility#Match the operator before the column]]

### Q12 · expert · Does an auto plan switch prove that observed latency improved? #level/senior

> [!success]- Answer
> No. The decision compares estimated costs. Verify actual work for common and rare parameters separately.
>
> **Learn it** · [[PostgreSQL Prepared Plans#Reproduce parameter-sensitive latency]]

## Related

[[_PostgreSQL Interview]]

> [!lesson-nav] PostgreSQL Interview · 4 of 11
> [[PostgreSQL Interview - Plans and Estimates|← Previous]] · [[_PostgreSQL Interview|Interview map]] · [[PostgreSQL Interview - Data Layout|Next → Data Layout]]
