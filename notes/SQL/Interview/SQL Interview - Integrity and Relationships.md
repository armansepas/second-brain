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
lessons: ["[[SQL Constraints]]", "[[SQL Relationships]]", "[[SQL Joins]]"]
questions: 12
---

# SQL Interview - Integrity and Relationships

> [!abstract] Integrity and Relationships
> Explain your prediction aloud, then name the assumption that would change your answer. Use the linked Job Board exercise to check it.

> [!ai] Verified on 2026-12-15
> The linked lesson SQL ran on PostgreSQL 19.0. The design questions ask you to reason about changes to those examples.

## Easy

### Q1 · easy · A posting arrives before its employer. What does a deferred foreign key permit?

> [!success]- Answer
> The reference may be incomplete within the transaction, but must hold when checked or committed.
>
> **Learn it** · [[SQL Constraints#Deferred checks and repair windows]]

### Q2 · easy · Where does an optional profile enforce one per user?

> [!success]- Answer
> Make the profile’s user reference unique or its primary key. This bounds profiles per user without requiring every user to have one.
>
> **Learn it** · [[SQL Relationships#Optional composite references]]

### Q3 · easy · A LEFT JOIN shows employer 8 even though it has no jobs. Why?

> [!success]- Answer
> A left join produces a null-extended row when the right side is empty.
>
> **Learn it** · [[SQL Joins#Top one per parent with LATERAL]]

## Medium

### Q4 · medium · Can SET CONSTRAINTS postpone a salary CHECK? #level/mid

> [!success]- Answer
> No. PostgreSQL evaluates CHECK on the changed row. Stage incomplete data separately.
>
> **Learn it** · [[SQL Constraints#Deferred checks and repair windows]]

### Q5 · medium · Does a partially null composite reference pass by default? #level/mid

> [!success]- Answer
> MATCH SIMPLE skips the lookup when any component is null.
>
> **Learn it** · [[SQL Relationships#Optional composite references]]

### Q6 · medium · Why is a global LIMIT 1 wrong for the newest job per employer? #level/mid

> [!success]- Answer
> It caps the complete result. The lateral subquery limits each employer independently.
>
> **Learn it** · [[SQL Joins#Top one per parent with LATERAL]]

## Hard

### Q7 · hard · How can the importer surface an error before commit? #level/senior

> [!success]- Answer
> Set the named constraint IMMEDIATE. PostgreSQL validates pending changes at the switch.
>
> **Learn it** · [[SQL Constraints#Deferred checks and repair windows]]

### Q8 · hard · How do you reject half-filled optional pairs? #level/senior

> [!success]- Answer
> MATCH FULL permits either two nulls or a complete matching key.
>
> **Learn it** · [[SQL Relationships#Optional composite references]]

### Q9 · hard · Which index supports newest-by-time probes for a single employer with ties broken by id? #level/senior

> [!success]- Answer
> Use company equality followed by descending publication time and id. This supports stopping at the first matching entry.
>
> **Learn it** · [[SQL Joins#Top one per parent with LATERAL]]

## Expert

### Q10 · expert · Why can replacing NO ACTION with RESTRICT break a repair batch? #level/senior

> [!success]- Answer
> RESTRICT prevents the parent operation immediately. Deferrable NO ACTION allows the transaction to repair the reference before checking.
>
> **Learn it** · [[SQL Constraints#Deferred checks and repair windows]]

### Q11 · expert · How can a mandatory tenant coexist with a missing recruiter? #level/senior

> [!success]- Answer
> Validate tenant separately. Use MATCH SIMPLE on the pair so a present user must belong to that tenant while a missing user remains legal.
>
> **Learn it** · [[SQL Relationships#Optional composite references]]

### Q12 · expert · When might a window beat thousands of lateral probes? #level/senior

> [!success]- Answer
> A broad report can favor one ordered pass over many separate lookups. Compare actual plans and buffers on representative data.
>
> **Learn it** · [[SQL Joins#Top one per parent with LATERAL]]

## Related

[[_SQL Interview]]

> [!lesson-nav] SQL Interview · 2 of 6
> [[SQL Interview - Modeling|← Previous]] · [[_SQL Interview|Interview map]] · [[SQL Interview - Expressions and Sets|Next → Expressions and Sets]]
