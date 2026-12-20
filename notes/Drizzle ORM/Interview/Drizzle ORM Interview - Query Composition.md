---
type: interview
status: draft
sources: ["[[src 2026-12-20 drizzle query composition]]", "[[src 2026-12-20 drizzle releases and lab]]"]
created: 2026-12-20
updated: 2026-12-20
verified:
review_after: 2027-06-20
generated_by: "gpt-6.3-astra · medium · Codex (T3 Code)"
levels: [junior, mid, senior]
aliases: []
tags: [drizzle, enriched, interview]
topics: ["[[_Drizzle ORM]]"]
lessons: ["[[Drizzle SQL Templates]]", "[[Drizzle Dynamic Queries]]", "[[Drizzle Prepared Queries]]", "[[Drizzle Pagination]]"]
questions: 12
---

# Drizzle ORM Interview - Query Composition

> [!abstract] Query Composition on the job board
> Start with [[Drizzle SQL Templates]] · [[Drizzle Dynamic Queries]] · [[Drizzle Prepared Queries]] · [[Drizzle Pagination]]. Answer aloud, then open the explanation and retry the linked example.

> [!tip] Assume the initial fixture unless the question changes it
> Core owns Rust (open, two slots), QA (closed) and Web (open). Design has no jobs. Stable means ORM 0.45.4 and Kit 0.31.11 with node-postgres. Preview means 1.0.0-rc.6.

> [!ai] Verified
> Questions refer to the linked lessons and their checks on PostgreSQL 19.0 and TypeScript 7.1.2. Hosted services, deployment choices and workload estimates are discussion cases.

## Easy

### Q1 · easy · Can the same placeholder stand for a column name or a title?

> [!success]- Answer
> **Short answer** — No. A placeholder represents a value. Choose columns and directions from a fixed map of allowed expressions.
>
> **Why** — sql.identifier quotes an identifier but does not decide whether the caller should access it. Keep sql.raw for trusted static grammar.
>
> **Learn it** — [[Drizzle SQL Templates#Three inputs]]

### Q2 · easy · Why is a second where rejected on a conventional builder?

> [!success]- Answer
> **Short answer** — The static API models a single WHERE clause. Construct one expression with and or or.
>
> **Why** — Use $dynamic for functions that extend an existing builder. Repeated where calls are not an automatic merge and can replace earlier conditions.
>
> **Learn it** — [[Drizzle Dynamic Queries#Builder modes]]

### Q3 · easy · How do job_by_id and id differ in the prepared example?

> [!success]- Answer
> **Short answer** — job_by_id identifies the statement. id is the input key for the changing parameter.
>
> **Why** — Missing placeholder values prevent correct execution. Keep a statement name unique per SQL shape on a session.
>
> **Learn it** — [[Drizzle Prepared Queries#Names]]

## Medium

### Q4 · medium · When is offset a reasonable choice? #level/mid

> [!success]- Answer
> **Short answer** — Use ordered limit and offset for shallow numbered pages or a requested jump.
>
> **Why** — Large offsets may discard many rows. Concurrent inserts or deletes before the offset can repeat or skip items.
>
> **Learn it** — [[Drizzle Pagination#Page numbers]]

### Q5 · medium · Does sql<number> convert a count string? #level/mid

> [!success]- Answer
> **Short answer** — No. It tells TypeScript an expected type. Use mapWith for runtime conversion or choose a suitable SQL cast.
>
> **Why** — Check driver return types and safe ranges first. A type assertion can hide a mismatch until arithmetic or serialization.
>
> **Learn it** — [[Drizzle SQL Templates#Decoding]]

### Q6 · medium · How can a pagination helper preserve the caller’s inferred columns? #level/mid

> [!success]- Answer
> **Short answer** — Use a generic builder constrained to PgSelect and return the extended builder.
>
> **Why** — Avoid casting to any or a fixed row shape. A helper that adds joins can change nullability and result shape. Test its inferred return type at the call site.
>
> **Learn it** — [[Drizzle Dynamic Queries#Helper types]]

## Hard

### Q7 · hard · Does one preparation warm every connection in a pool? #level/senior

> [!success]- Answer
> **Short answer** — No. Named server-side statements are tied to backend sessions.
>
> **Why** — Connection churn and transaction poolers can change reuse. Check the pooler’s prepared statement support and driver mode before depending on session state.
>
> **Learn it** — [[Drizzle Prepared Queries#Pool behavior]]

### Q8 · hard · How do you paginate by descending posted time with duplicate timestamps? #level/senior

> [!success]- Answer
> **Short answer** — Order by time then ID descending. Request earlier times or equal time with a smaller ID.
>
> **Why** — Carry both values at database precision. Define null placement and encode the filter context so a cursor cannot silently change scope.
>
> **Learn it** — [[Drizzle Pagination#Ties]]

### Q9 · hard · How do you combine several optional expressions without manually renumbering placeholders? #level/senior

> [!success]- Answer
> **Short answer** — Compose tagged fragments using sql.join with a trusted separator or append to sql.empty().
>
> **Why** — sql.fromList concatenates fragments without a separator. Preserve parameter objects throughout. Branch explicitly when a list is empty so the surrounding SQL is valid.
>
> **Learn it** — [[Drizzle SQL Templates#Fragments]]

## Expert

### Q10 · expert · How do you catch a leaked team filter if all test jobs belong to Core? #level/senior

> [!success]- Answer
> **Short answer** — Add an eligible listing in another team. Assert it stays absent for each toggle combination.
>
> **Why** — Inspect toSQL and parameters as well. A green test on a single-tenant fixture cannot distinguish scoped and unscoped reads.
>
> **Learn it** — [[Drizzle Dynamic Queries#Scope regression]]

### Q11 · expert · Can a prepared lookup be slower for a very common tenant? #level/senior

> [!success]- Answer
> **Short answer** — Yes. A generic plan may be poor for skewed values compared with a value-specific plan.
>
> **Why** — Compare rare and common values, pool waits, planning and execution separately. Preparing a query cannot replace a missing index or reduce a huge result.
>
> **Learn it** — [[Drizzle Prepared Queries#Measurement]]

### Q12 · expert · Does keyset pagination produce a frozen export? #level/senior

> [!success]- Answer
> **Short answer** — No. Updates can move a row across a cursor between requests.
>
> **Why** — Prefer immutable ordering keys. For a consistent export consider a bounded snapshot strategy. Match equality filters and ordering to the index and verify the plan rather than assuming a seek.
>
> **Learn it** — [[Drizzle Pagination#Moving keys]]

> [!lesson-nav] Drizzle ORM Interview · 8 of 11
> [[Drizzle ORM Interview - Writes|← Previous]] · [[_Drizzle ORM Interview|Interview map]] · [[Drizzle ORM Interview - Kit Workflows|Next → Kit Workflows]]
