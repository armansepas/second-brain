---
type: interview
status: draft
sources: ["[[src 2026-12-20 drizzle reports]]", "[[src 2026-12-20 drizzle releases and lab]]"]
created: 2026-12-20
updated: 2026-12-20
verified:
review_after: 2027-06-20
generated_by: "gpt-6.3-astra · medium · Codex (T3 Code)"
levels: [junior, mid, senior]
aliases: []
tags: [drizzle, enriched, interview]
topics: ["[[_Drizzle ORM]]"]
lessons: ["[[Drizzle Grouping and Aggregates]]", "[[Drizzle Subqueries and Set Operations]]"]
questions: 12
---

# Drizzle ORM Interview - Reports

> [!abstract] Reports on the job board
> Start with [[Drizzle Grouping and Aggregates]] · [[Drizzle Subqueries and Set Operations]]. Answer aloud, then open the explanation and retry the linked example.

> [!tip] Assume the initial fixture unless the question changes it
> Core owns Rust (open, two slots), QA (closed) and Web (open). Design has no jobs. Stable means ORM 0.45.4 and Kit 0.31.11 with node-postgres. Preview means 1.0.0-rc.6.

> [!ai] Verified
> Questions refer to the linked lessons and their checks on PostgreSQL 19.0 and TypeScript 7.1.2. Hosted services, deployment choices and workload estimates are discussion cases.

## Easy

### Q1 · easy · What does count(*) measure after a left join?

> [!success]- Answer
> **Short answer** — It counts output rows, including a placeholder for an unmatched parent.
>
> **Why** — count(jobs.id) skips the null child. Use the latter for actual matches.
>
> **Learn it** — [[Drizzle Grouping and Aggregates#Counting]]

### Q2 · easy · What does as do for a subquery in FROM?

> [!success]- Answer
> **Short answer** — It gives the derived table a name so the outer query can reference fields.
>
> **Why** — For a computed SQL expression also alias that expression before reading it through the subquery.
>
> **Learn it** — [[Drizzle Subqueries and Set Operations#Scope]]

### Q3 · easy · Where does a minimum listing count belong?

> [!success]- Answer
> **Short answer** — Use HAVING after grouping because the count is a group result.
>
> **Why** — WHERE eliminates individual rows first. Put eligibility in the join condition when groups with zero eligible children must remain.
>
> **Learn it** — [[Drizzle Grouping and Aggregates#Filtering]]

## Medium

### Q4 · medium · Which operation keeps every event from two feeds? #level/mid

> [!success]- Answer
> **Short answer** — unionAll appends both sets without deduplicating rows.
>
> **Why** — union removes equal output tuples. It can introduce extra work and lose repeated events with identical projected values.
>
> **Learn it** — [[Drizzle Subqueries and Set Operations#Duplicate handling]]

### Q5 · medium · How would you report total slots and the largest listing? #level/mid

> [!success]- Answer
> **Short answer** — Use sum for the total and max for the largest. min and avg answer the corresponding lower bound and mean.
>
> **Why** — Decide whether an empty sum should remain null or be displayed as zero. Inspect numeric result types before calculating in JavaScript.
>
> **Learn it** — [[Drizzle Grouping and Aggregates#Aggregate choice]]

### Q6 · medium · Why reject a union of id then title with title then id? #level/mid

> [!success]- Answer
> **Short answer** — Set operations align columns by position and require compatible result types.
>
> **Why** — Match key order and compatible selected fields in both builders. An identical-looking set of TypeScript property names is insufficient.
>
> **Learn it** — [[Drizzle Subqueries and Set Operations#Compatibility]]

## Hard

### Q7 · hard · When does db.$count simplify a report? #level/senior

> [!success]- Answer
> **Short answer** — It gives a scalar count of a table with an optional filter and can be used as a subquery.
>
> **Why** — For many teams avoid awaiting one count per team. Compare a correlated count in one statement with grouped aggregation.
>
> **Learn it** — [[Drizzle Grouping and Aggregates#Separate count]]

### Q8 · hard · How can you find advertised IDs that have no eligible counterpart? #level/senior

> [!success]- Answer
> **Short answer** — Use except on matching ID projections. intersect instead keeps the overlap.
>
> **Why** — Their All variants preserve multiplicities according to subtraction or minimum counts. Choose uniqueness deliberately.
>
> **Learn it** — [[Drizzle Subqueries and Set Operations#Set difference]]

### Q9 · hard · How can another join inflate slot totals even if countDistinct fixes the job count? #level/senior

> [!success]- Answer
> **Short answer** — Each job’s slots repeat for every matching secondary row.
>
> **Why** — Sum before joining the extra dimension. sumDistinct on the slot value loses legitimate equal values from different jobs.
>
> **Learn it** — [[Drizzle Grouping and Aggregates#Fan-out]]

## Expert

### Q10 · expert · Will sorting each branch give a globally sorted feed? #level/senior

> [!success]- Answer
> **Short answer** — No. Apply orderBy to the combined result for a final order.
>
> **Why** — Per-branch order with limit can choose candidates. Apply a separate deterministic final order before paginating the combined set.
>
> **Learn it** — [[Drizzle Subqueries and Set Operations#Ordering scope]]

### Q11 · expert · Why can a huge count look plausible yet be wrong in JavaScript? #level/senior

> [!success]- Answer
> **Short answer** — PostgreSQL count returns a large integer. Convenience number mapping has a finite safe range.
>
> **Why** — Preserve a text or bigint representation when exact large values matter. sql<number> only declares a type. It cannot perform decoding.
>
> **Learn it** — [[Drizzle Grouping and Aggregates#Precision]]

### Q12 · expert · Does giving an expensive query a CTE name guarantee a faster plan? #level/senior

> [!success]- Answer
> **Short answer** — No. The planner can inline or materialize eligible CTEs depending on usage and constraints.
>
> **Why** — Inspect EXPLAIN with realistic filters. A named query can improve readability while blocking useful restriction pushdown in a materialized plan.
>
> **Learn it** — [[Drizzle Subqueries and Set Operations#Repeated work]]

> [!lesson-nav] Drizzle ORM Interview · 5 of 11
> [[Drizzle ORM Interview - Reading Rows|← Previous]] · [[_Drizzle ORM Interview|Interview map]] · [[Drizzle ORM Interview - Relations|Next → Relations]]
