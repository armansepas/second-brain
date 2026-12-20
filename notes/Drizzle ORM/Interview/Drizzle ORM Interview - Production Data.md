---
type: interview
status: draft
sources: ["[[src 2026-12-20 drizzle production data]]", "[[src 2026-12-20 drizzle releases and lab]]"]
created: 2026-12-20
updated: 2026-12-20
verified:
review_after: 2027-06-20
generated_by: "gpt-6.3-astra · medium · Codex (T3 Code)"
levels: [junior, mid, senior]
aliases: []
tags: [drizzle, enriched, interview]
topics: ["[[_Drizzle ORM]]"]
lessons: ["[[Drizzle Deterministic Seeding]]", "[[Drizzle Runtime Validation]]", "[[Drizzle Caching and Replicas]]", "[[Drizzle Serverless Performance]]"]
questions: 12
---

# Drizzle ORM Interview - Production Data

> [!abstract] Production Data on the job board
> Start with [[Drizzle Deterministic Seeding]] · [[Drizzle Runtime Validation]] · [[Drizzle Caching and Replicas]] · [[Drizzle Serverless Performance]]. Answer aloud, then open the explanation and retry the linked example.

> [!tip] Assume the initial fixture unless the question changes it
> Core owns Rust (open, two slots), QA (closed) and Web (open). Design has no jobs. Stable means ORM 0.45.4 and Kit 0.31.11 with node-postgres. Preview means 1.0.0-rc.6.

> [!ai] Verified
> Questions refer to the linked lessons and their checks on PostgreSQL 19.0 and TypeScript 7.1.2. Hosted services, deployment choices and workload estimates are discussion cases.

## Easy

### Q1 · easy · How would you generate many jobs for a few teams?

> [!success]- Answer
> **Short answer** — Use refine to override counts and columns and with to set child multiplicity along known references.
>
> **Why** — Pick generators for constrained IDs, title vocabulary and realistic date ranges. Weighted choices can model skew. Use explicit examples for rare edge cases instead of relying on chance.
>
> **Learn it** — [[Drizzle Deterministic Seeding#Refinements]]

### Q2 · easy · Which generator suits a partial edit?

> [!success]- Answer
> **Short answer** — Use createUpdateSchema for mutable fields, then restrict editable keys. createInsertSchema describes creation and createSelectSchema describes reads.
>
> **Why** — An API response with fewer fields than a full select needs its own projection. Generated and defaulted columns have different write requirements.
>
> **Learn it** — [[Drizzle Runtime Validation#Three schemas]]

### Q3 · easy · What does $withCache do after a cache adapter is configured?

> [!success]- Answer
> **Short answer** — It opts a query into caching, or accepts false to bypass global caching.
>
> **Why** — The configuration can include a lifetime, a tag and autoInvalidate. Use tenant, permission scope, filter and pagination in any custom key. Raw execute calls do not automatically participate.
>
> **Learn it** — [[Drizzle Caching and Replicas#Cache control]]

## Medium

### Q4 · medium · Why might an HTTP driver fit a short read-only function? #level/mid

> [!success]- Answer
> **Short answer** — A request-oriented transport can avoid maintaining a long-lived session for one query.
>
> **Why** — Check transaction support, connection reuse and runtime constraints. A multi-step interactive transaction needs an adapter that preserves its required semantics.
>
> **Learn it** — [[Drizzle Serverless Performance#Transport]]

### Q5 · medium · Why might seeding a subset of tables fail? #level/mid

> [!success]- Answer
> **Short answer** — A required reference may point to a parent omitted from the supplied schema.
>
> **Why** — Include the parent or supply known valid keys. Check unique value capacity and composite uniqueness separately. Verify the generated graph with queries.
>
> **Learn it** — [[Drizzle Deterministic Seeding#Missing parents]]

### Q6 · medium · How does replacing a field differ from refining its generated schema? #level/mid

> [!success]- Answer
> **Short answer** — A direct replacement supplies the entire validator. A callback starts from the derived field schema.
>
> **Why** — Retest nullability, optionality, coercion and transformations. A schema factory can centralize coercion policy. Never infer permission from a field being valid.
>
> **Learn it** — [[Drizzle Runtime Validation#Override policy]]

## Hard

### Q7 · hard · Why could cached rows survive a successful external update? #level/senior

> [!success]- Answer
> **Short answer** — The external writer may never notify the ORM cache.
>
> **Why** — Invalidate after commit through the adapter or a coordinated event. Use a bounded expiry as a fallback. Turning off automatic invalidation transfers that responsibility to the application.
>
> **Learn it** — [[Drizzle Caching and Replicas#Invalidation]]

### Q8 · hard · Does Promise.all eliminate N plus one? #level/senior

> [!success]- Answer
> **Short answer** — No. It overlaps calls but keeps the same number of statements and can exhaust a small pool.
>
> **Why** — Compare one aggregate, a batched ID lookup and bounded nested queries. Inspect row multiplication and payload size alongside query count.
>
> **Learn it** — [[Drizzle Serverless Performance#Query count]]

### Q9 · hard · Can a test reset safely target one table in a shared database? #level/senior

> [!success]- Answer
> **Short answer** — Do not assume that. PostgreSQL reset operations can cascade through references.
>
> **Why** — Use an isolated database, inspect dependencies and separate destructive setup from normal app execution. Record generator version and options with the failing fixture.
>
> **Learn it** — [[Drizzle Deterministic Seeding#Reset scope]]

## Expert

### Q10 · expert · Two requests pass validation for the same title. Can both succeed? #level/senior

> [!success]- Answer
> **Short answer** — The unique constraint must decide the race. Parsing checks the submitted shape before either transaction commits.
>
> **Why** — Translate the violated business key into a deliberate response. A preflight existence check can improve feedback but cannot enforce uniqueness.
>
> **Learn it** — [[Drizzle Runtime Validation#Time of check]]

### Q11 · expert · How can invalidation still refill a stale value? #level/senior

> [!success]- Answer
> **Short answer** — A cache miss can read a lagging replica and store its old result again.
>
> **Why** — Use a primary read or a freshness barrier for critical refills. Measure lag, key age and cache decisions separately. After upgrading verify the new routing default before comparing primary load.
>
> **Learn it** — [[Drizzle Caching and Replicas#Double staleness]]

### Q12 · expert · How would you separate cold start from database latency? #level/senior

> [!success]- Answer
> **Short answer** — Measure startup, connection acquisition, execution, transfer and decoding independently across cold and warm runs.
>
> **Why** — Track tail latency and database sessions as concurrency rises. A per-instance pool cap multiplies across workers. Reserve capacity and consider a compatible pooler before increasing concurrency.
>
> **Learn it** — [[Drizzle Serverless Performance#Capacity test]]

> [!lesson-nav] Drizzle ORM Interview · 11 of 11
> [[Drizzle ORM Interview - Release Operations|← Previous]] · [[_Drizzle ORM Interview|Interview map]]
