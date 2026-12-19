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
lessons: ["[[SQL Overview]]", "[[SQL Tables and Keys]]", "[[SQL Normalization]]"]
questions: 12
---

# SQL Interview - Modeling

> [!abstract] Modeling
> Explain your prediction aloud, then name the assumption that would change your answer. Use the linked Job Board exercise to check it.

> [!ai] Verified on 2026-12-15
> The linked lesson SQL ran on PostgreSQL 19.0. The design questions ask you to reason about changes to those examples.

## Easy

### Q1 · easy · What does grain describe?

> [!success]- Answer
> The entity or event represented by one result row. A job and a company imply different counting rules.
>
> **Learn it** · [[SQL Overview#Grain before syntax]]

### Q2 · easy · Which clause enforces unique generated ids?

> [!success]- Answer
> PRIMARY KEY enforces uniqueness and presence. Identity supplies defaults.
>
> **Learn it** · [[SQL Tables and Keys#Generated values and business identity]]

### Q3 · easy · What makes company_id determine current_name?

> [!success]- Answer
> Every row with that id must agree on the current name under the business rule.
>
> **Learn it** · [[SQL Normalization#Test a dependency with a counterexample]]

## Medium

### Q4 · medium · Why did projecting company_id leave duplicate values? #level/mid

> [!success]- Answer
> Selecting fewer columns keeps row multiplicity. Two jobs can belong to the same company.
>
> **Learn it** · [[SQL Overview#Grain before syntax]]

### Q5 · medium · Which identity mode permits explicit imports without an override? #level/mid

> [!success]- Answer
> BY DEFAULT accepts supplied values. Check the sequence position after importing explicit keys.
>
> **Learn it** · [[SQL Tables and Keys#Generated values and business identity]]

### Q6 · medium · Why keep an application email after a profile edit? #level/mid

> [!success]- Answer
> It records the submitted value at a particular event. Updating it would corrupt the historical fact.
>
> **Learn it** · [[SQL Normalization#Test a dependency with a counterexample]]

## Hard

### Q7 · hard · When does DISTINCT name lose employers? #level/senior

> [!success]- Answer
> Two distinct identifiers can share one displayed name. Preserve the key until the final projection.
>
> **Learn it** · [[SQL Overview#Grain before syntax]]

### Q8 · hard · Why can a failed insert leave an id gap? #level/senior

> [!success]- Answer
> Sequence allocation is not undone by abort. A missing number cannot prove that a job was deleted.
>
> **Learn it** · [[SQL Tables and Keys#Generated values and business identity]]

### Q9 · hard · Does a clean dependency query establish third normal form? #level/senior

> [!success]- Answer
> It only checks one dependency on one sample. Identify candidate keys and reason about every required dependency.
>
> **Learn it** · [[SQL Normalization#Test a dependency with a counterexample]]

## Expert

### Q10 · expert · How would you validate a report promising one row per employer? #level/senior

> [!success]- Answer
> Compare row count with distinct non-null keys and reconcile the keys against the expected employers. Equal counts alone miss absent employers.
>
> **Learn it** · [[SQL Overview#Grain before syntax]]

### Q11 · expert · Can a globally unique surrogate prevent duplicate imports? #level/senior

> [!success]- Answer
> It distinguishes rows even when they describe the same job. Enforce uniqueness on the actual import identity too.
>
> **Learn it** · [[SQL Tables and Keys#Generated values and business identity]]

### Q12 · expert · Why can COUNT(DISTINCT name) miss a disagreement between NULL and A? #level/senior

> [!success]- Answer
> COUNT DISTINCT ignores NULL inputs. Test missing values separately when completeness is part of the rule.
>
> **Learn it** · [[SQL Normalization#Test a dependency with a counterexample]]

## Related

[[_SQL Interview]]

> [!lesson-nav] SQL Interview · 1 of 6
> [[_SQL Interview|← Previous]] · [[_SQL Interview|Interview map]] · [[SQL Interview - Integrity and Relationships|Next → Integrity and Relationships]]
