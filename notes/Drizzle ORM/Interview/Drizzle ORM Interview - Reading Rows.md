---
type: interview
status: draft
sources: ["[[src 2026-12-20 drizzle reading rows]]", "[[src 2026-12-20 drizzle releases and lab]]"]
created: 2026-12-20
updated: 2026-12-20
verified:
review_after: 2027-06-20
generated_by: "gpt-6.3-astra · medium · Codex (T3 Code)"
levels: [junior, mid, senior]
aliases: []
tags: [drizzle, enriched, interview]
topics: ["[[_Drizzle ORM]]"]
lessons: ["[[Drizzle Select and Projections]]", "[[Drizzle Filters and Operators]]", "[[Drizzle Joins and Aliases]]"]
questions: 12
---

# Drizzle ORM Interview - Reading Rows

> [!abstract] Reading Rows on the job board
> Start with [[Drizzle Select and Projections]] · [[Drizzle Filters and Operators]] · [[Drizzle Joins and Aliases]]. Answer aloud, then open the explanation and retry the linked example.

> [!tip] Assume the initial fixture unless the question changes it
> Core owns Rust (open, two slots), QA (closed) and Web (open). Design has no jobs. Stable means ORM 0.45.4 and Kit 0.31.11 with node-postgres. Preview means 1.0.0-rc.6.

> [!ai] Verified
> Questions refer to the linked lessons and their checks on PostgreSQL 19.0 and TypeScript 7.1.2. Hosted services, deployment choices and workload estimates are discussion cases.

## Easy

### Q1 · easy · Does selecting role rename the database column?

> [!success]- Answer
> **Short answer** — No. The property is named role in the returned object.
>
> **Why** — The source remains jobs.title. Use a SQL alias when a subsequent SQL query must reference a computed field.
>
> **Learn it** — [[Drizzle Select and Projections#Projection]]

### Q2 · easy · Why does equality with NULL miss a row with no closing date?

> [!success]- Answer
> **Short answer** — SQL equality with NULL evaluates to unknown. Use isNull or isNotNull.
>
> **Why** — WHERE keeps only true. A negated unknown is still unknown. Decide explicitly whether missing values should count.
>
> **Learn it** — [[Drizzle Filters and Operators#Null semantics]]

### Q3 · easy · When would innerJoin be a better fit than leftJoin?

> [!success]- Answer
> **Short answer** — Use innerJoin when both sides must exist. It drops teams without a matching job.
>
> **Why** — rightJoin preserves the right side and fullJoin preserves both. crossJoin pairs every combination, so check the product of the input counts.
>
> **Learn it** — [[Drizzle Joins and Aliases#Preservation]]

## Medium

### Q4 · medium · How can admins see slots without exposing them on the public path? #level/mid

> [!success]- Answer
> **Short answer** — Build a projection with a conditional object spread controlled by trusted authorization.
>
> **Why** — The TypeScript result may make that key optional. Explicit public allowlists avoid accidentally returning new fields through a whole-row spread.
>
> **Learn it** — [[Drizzle Select and Projections#Conditional fields]]

### Q5 · medium · How would you filter a list of permitted team IDs? #level/mid

> [!success]- Answer
> **Short answer** — Use inArray on the scalar team ID. For no permitted teams return no rows.
>
> **Why** — Use notInArray for exclusions with known non-null members. between includes both boundaries. Use half-open comparisons for adjacent time windows.
>
> **Learn it** — [[Drizzle Filters and Operators#Membership]]

### Q6 · medium · How can one job reference another job as its replacement? #level/mid

> [!success]- Answer
> **Short answer** — Give the second occurrence a distinct alias and join the replacement ID to that alias’s ID.
>
> **Why** — Use the alias consistently in conditions and selections. A left join keeps jobs without a replacement. Nested selection can make the whole related object nullable.
>
> **Learn it** — [[Drizzle Joins and Aliases#Aliases]]

## Hard

### Q7 · hard · Why do two rows survive selectDistinct when their titles match? #level/senior

> [!success]- Answer
> **Short answer** — DISTINCT compares the entire selected tuple, including any differing IDs.
>
> **Why** — Project only the deduplication key for unique values. For one full row per team on PostgreSQL use selectDistinctOn with the team first in the order.
>
> **Learn it** — [[Drizzle Select and Projections#Deduplication]]

### Q8 · hard · A tag filter must match any selected skill. Which operator fits? #level/senior

> [!success]- Answer
> **Short answer** — Use arrayOverlaps for an intersection with a PostgreSQL array. arrayContains requires all requested members.
>
> **Why** — arrayContained tests the reverse direction. For normalized links use exists or notExists on a correlated subquery to avoid multiplying parents.
>
> **Learn it** — [[Drizzle Filters and Operators#Collection tests]]

### Q9 · hard · Why did one team with three jobs and two contacts produce six rows? #level/senior

> [!success]- Answer
> **Short answer** — Two independent child joins multiply matching combinations.
>
> **Why** — Aggregate each child collection separately or use existence tests if only presence matters. DISTINCT cannot reconstruct missing business meaning from arbitrary projections.
>
> **Learn it** — [[Drizzle Joins and Aliases#Cardinality]]

## Expert

### Q10 · expert · Which job does DISTINCT ON keep when two timestamps tie? #level/senior

> [!success]- Answer
> **Short answer** — It keeps the first under the supplied order. A tie without a final unique key leaves that choice unstable.
>
> **Why** — Order by the grouping key, then descending time and a unique ID. A final display order across winners may require an outer query.
>
> **Learn it** — [[Drizzle Select and Projections#Winning row]]

### Q11 · expert · Parameter binding works but a search for percent matches everything. Why? #level/senior

> [!success]- Answer
> **Short answer** — Binding separates values from syntax. Percent and underscore still have wildcard meaning inside a LIKE pattern.
>
> **Why** — Define whether search accepts patterns. For literal matching escape the escape character and wildcards consistently or choose a literal substring operation.
>
> **Learn it** — [[Drizzle Filters and Operators#Pattern input]]

### Q12 · expert · How do you return the newest open job per team and keep empty teams? #level/senior

> [!success]- Answer
> **Short answer** — Use leftJoinLateral with a correlated subquery ordered by recency and a tie-breaker, limited to one.
>
> **Why** — A global limit applies to the entire result. Inner lateral drops empty parents. Compare a per-team index probe with a ranked set for many parents.
>
> **Learn it** — [[Drizzle Joins and Aliases#Per-parent limits]]

> [!lesson-nav] Drizzle ORM Interview · 4 of 11
> [[Drizzle ORM Interview - Database Objects|← Previous]] · [[_Drizzle ORM Interview|Interview map]] · [[Drizzle ORM Interview - Reports|Next → Reports]]
