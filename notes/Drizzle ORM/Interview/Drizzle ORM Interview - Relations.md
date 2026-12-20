---
type: interview
status: draft
sources: ["[[src 2026-12-20 drizzle relations]]", "[[src 2026-12-20 drizzle releases and lab]]"]
created: 2026-12-20
updated: 2026-12-20
verified:
review_after: 2027-06-20
generated_by: "gpt-6.3-astra · medium · Codex (T3 Code)"
levels: [junior, mid, senior]
aliases: []
tags: [drizzle, enriched, interview]
topics: ["[[_Drizzle ORM]]"]
lessons: ["[[Drizzle Defining Relations]]", "[[Drizzle Nested Queries]]", "[[Drizzle Relational API Migration]]"]
questions: 12
---

# Drizzle ORM Interview - Relations

> [!abstract] Relations on the job board
> Start with [[Drizzle Defining Relations]] · [[Drizzle Nested Queries]] · [[Drizzle Relational API Migration]]. Answer aloud, then open the explanation and retry the linked example.

> [!tip] Assume the initial fixture unless the question changes it
> Core owns Rust (open, two slots), QA (closed) and Web (open). Design has no jobs. Stable means ORM 0.45.4 and Kit 0.31.11 with node-postgres. Preview means 1.0.0-rc.6.

> [!ai] Verified
> Questions refer to the linked lessons and their checks on PostgreSQL 19.0 and TypeScript 7.1.2. Hosted services, deployment choices and workload estimates are discussion cases.

## Easy

### Q1 · easy · Does declaring a relation stop an invalid team ID?

> [!success]- Answer
> **Short answer** — No. It describes traversal for the query API. A database foreign key enforces the reference.
>
> **Why** — Migrations should contain the actual reference if orphan rows are forbidden, including for writers outside Drizzle.
>
> **Learn it** — [[Drizzle Defining Relations#Enforcement]]

### Q2 · easy · How do findMany and findFirst represent misses?

> [!success]- Answer
> **Short answer** — findMany returns an empty array. findFirst returns undefined.
>
> **Why** — A parent can exist even if its child array is empty. Handle both levels of absence independently.
>
> **Learn it** — [[Drizzle Nested Queries#Optional results]]

### Q3 · easy · What changes at initialization in the preview?

> [!success]- Answer
> **Short answer** — Build a central defineRelations map and pass it as relations to the driver.
>
> **Why** — Stable examples register tables and separate relations declarations through schema. Keep each project on one API family.
>
> **Learn it** — [[Drizzle Relational API Migration#Registration]]

## Medium

### Q4 · medium · What turns a many-to-one link into a true one-to-one constraint? #level/mid

> [!success]- Answer
> **Short answer** — Enforce uniqueness on the referencing key as well as its foreign key.
>
> **Why** — A one helper describes the requested shape. Without uniqueness, multiple referencing rows can still target one parent.
>
> **Learn it** — [[Drizzle Defining Relations#Cardinality]]

### Q5 · medium · How can you return names and job titles without returning IDs? #level/mid

> [!success]- Answer
> **Short answer** — Project columns at each level. Use true for included keys or an exclusion-only map using false.
>
> **Why** — An empty columns object can leave only requested relations. Avoid mixing modes. Include keys needed by the UI for identity.
>
> **Learn it** — [[Drizzle Nested Queries#Field selection]]

### Q6 · medium · How does the preview express ascending ID order? #level/mid

> [!success]- Answer
> **Short answer** — Use an orderBy object mapping id to asc, or a supported callback.
>
> **Why** — Stable uses SQL order expressions. For callbacks use the scoped table. Verify ties and null ordering against baseline results.
>
> **Learn it** — [[Drizzle Relational API Migration#Sorting]]

## Hard

### Q7 · hard · How would you distinguish hiring team and billing team on the same job? #level/senior

> [!success]- Answer
> **Short answer** — Use separate keys and pair each stable relation with a matching relationName on its reverse edge.
>
> **Why** — Names alone cannot fix the wrong field mapping. Use a fixture where the teams differ and assert both traversals.
>
> **Learn it** — [[Drizzle Defining Relations#Ambiguity]]

### Q8 · hard · Does filtering nested jobs to open remove empty teams? #level/senior

> [!success]- Answer
> **Short answer** — No. It restricts children under each parent.
>
> **Why** — To require an eligible child on stable, filter parents with a correlated exists in the SQL builder. Verify parent count separately from child count.
>
> **Learn it** — [[Drizzle Nested Queries#Filter location]]

### Q9 · hard · Why does an optional field explicitly set to undefined break an RC filter? #level/senior

> [!success]- Answer
> **Short answer** — The preview rejects explicit undefined. Omit the key or use the documented EmptyFilter sentinel.
>
> **Why** — Test a missing parameter separately from false and zero. Truthiness-based object construction can discard valid values.
>
> **Learn it** — [[Drizzle Relational API Migration#Absent input]]

## Expert

### Q10 · expert · How do you keep the same skill from being assigned twice? #level/senior

> [!success]- Answer
> **Short answer** — Model job_skills with two references and a composite primary or unique key.
>
> **Why** — Stable nested reads traverse the junction explicitly. Store relationship attributes there, such as required experience. A polymorphic ID with no single target loses ordinary foreign-key protection.
>
> **Learn it** — [[Drizzle Defining Relations#Many-to-many]]

### Q11 · expert · How can a single nested query still overload a service? #level/senior

> [!success]- Answer
> **Short answer** — An unbounded parent page times unbounded children creates large payloads and decoding work.
>
> **Why** — Bound both levels, order each deterministically and inspect generated SQL. Stable relational offset is top-level. Use a separate child query for deeper pages. Use aliased extras for computed fields and explicit SQL for grouped aggregates.
>
> **Learn it** — [[Drizzle Nested Queries#Deep pages]]

### Q12 · expert · Is a preview relation filter with an empty object an existence check? #level/senior

> [!success]- Answer
> **Short answer** — No. An empty relation object is skipped. Use true for existence and false for absence.
>
> **Why** — Version 2 also supports filtering through related rows and nested offsets. Compare a team with no jobs and one with closed jobs only before relying on equivalence.
>
> **Learn it** — [[Drizzle Relational API Migration#Existence]]

> [!lesson-nav] Drizzle ORM Interview · 6 of 11
> [[Drizzle ORM Interview - Reports|← Previous]] · [[_Drizzle ORM Interview|Interview map]] · [[Drizzle ORM Interview - Writes|Next → Writes]]
