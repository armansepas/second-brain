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
lessons: ["[[SQL Nulls and Predicates]]", "[[SQL Types and Expressions]]", "[[SQL Set Operations]]"]
questions: 12
---

# SQL Interview - Expressions and Sets

> [!abstract] Expressions and Sets
> Explain your prediction aloud, then name the assumption that would change your answer. Use the linked Job Board exercise to check it.

> [!ai] Verified on 2026-12-15
> The linked lesson SQL ran on PostgreSQL 19.0. The design questions ask you to reason about changes to those examples.

## Easy

### Q1 · easy · What does NULL = NULL return?

> [!success]- Answer
> Unknown. Use IS NULL for missingness.
>
> **Learn it** · [[SQL Nulls and Predicates#Who passes the filter]]

### Q2 · easy · What does PostgreSQL return for integer 1 divided by 3?

> [!success]- Answer
> Zero. PostgreSQL truncates integral division toward zero.
>
> **Learn it** · [[SQL Types and Expressions#Build a rate with units]]

### Q3 · easy · Which operator keeps every import event?

> [!success]- Answer
> UNION ALL appends occurrences without deduplication.
>
> **Learn it** · [[SQL Set Operations#Combine feeds without losing evidence]]

## Medium

### Q4 · medium · High means salary above 50. How can the other bucket also include missing salaries? #level/mid

> [!success]- Answer
> Use (salary > 50) IS NOT TRUE. It accepts false and unknown.
>
> **Learn it** · [[SQL Nulls and Predicates#Who passes the filter]]

### Q5 · medium · Where should a numeric cast go to avoid losing the fractional part of an integer ratio? #level/mid

> [!success]- Answer
> On an operand before division. Casting the already truncated quotient cannot restore a fraction.
>
> **Learn it** · [[SQL Types and Expressions#Build a rate with units]]

### Q6 · medium · Why did UNION keep two copies of job 7 with different sources? #level/mid

> [!success]- Answer
> It compares the whole projected row. The source labels differ.
>
> **Learn it** · [[SQL Set Operations#Combine feeds without losing evidence]]

## Hard

### Q7 · hard · Why can a CHECK pass when the same WHERE drops the row? #level/senior

> [!success]- Answer
> CHECK rejects false only. WHERE accepts true only. Add NOT NULL if absence is illegal.
>
> **Learn it** · [[SQL Nulls and Predicates#Who passes the filter]]

### Q8 · hard · Why avoid defaulting every undefined conversion rate to zero? #level/senior

> [!success]- Answer
> No applications and applications with no offers carry different evidence. Preserve the denominator or a separate label.
>
> **Learn it** · [[SQL Types and Expressions#Build a rate with units]]

### Q9 · hard · What remains when three left copies meet two right copies under EXCEPT ALL? #level/senior

> [!success]- Answer
> One copy survives subtraction. Plain EXCEPT would remove that value entirely.
>
> **Learn it** · [[SQL Set Operations#Combine feeds without losing evidence]]

## Expert

### Q10 · expert · Can two missing keys match in an anti-join test? #level/senior

> [!success]- Answer
> Ordinary equality never matches them. IS NOT DISTINCT FROM inside NOT EXISTS makes them match if the domain requires it.
>
> **Learn it** · [[SQL Nulls and Predicates#Who passes the filter]]

### Q11 · expert · Can a dead CASE branch always hide a constant divide-by-zero? #level/senior

> [!success]- Answer
> No. Constant folding can evaluate it during planning. Guard the divisor directly with NULLIF.
>
> **Learn it** · [[SQL Types and Expressions#Build a rate with units]]

### Q12 · expert · How is A UNION B INTERSECT C grouped? #level/senior

> [!success]- Answer
> The intersection runs as B INTERSECT C before the union. Parenthesize an intended left-to-right result.
>
> **Learn it** · [[SQL Set Operations#Combine feeds without losing evidence]]

## Related

[[_SQL Interview]]

> [!lesson-nav] SQL Interview · 3 of 6
> [[SQL Interview - Integrity and Relationships|← Previous]] · [[_SQL Interview|Interview map]] · [[SQL Interview - Reporting|Next → Reporting]]
