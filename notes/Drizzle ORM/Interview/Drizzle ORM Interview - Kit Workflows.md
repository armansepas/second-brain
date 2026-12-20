---
type: interview
status: draft
sources: ["[[src 2026-12-20 drizzle kit workflows]]", "[[src 2026-12-20 drizzle releases and lab]]"]
created: 2026-12-20
updated: 2026-12-20
verified:
review_after: 2027-06-20
generated_by: "gpt-6.3-astra · medium · Codex (T3 Code)"
levels: [junior, mid, senior]
aliases: []
tags: [drizzle, enriched, interview]
topics: ["[[_Drizzle ORM]]"]
lessons: ["[[Drizzle Kit Configuration]]", "[[Drizzle Kit Generate and Migrate]]", "[[Drizzle Kit Push and Pull]]"]
questions: 12
---

# Drizzle ORM Interview - Kit Workflows

> [!abstract] Kit Workflows on the job board
> Start with [[Drizzle Kit Configuration]] · [[Drizzle Kit Generate and Migrate]] · [[Drizzle Kit Push and Pull]]. Answer aloud, then open the explanation and retry the linked example.

> [!tip] Assume the initial fixture unless the question changes it
> Core owns Rust (open, two slots), QA (closed) and Web (open). Design has no jobs. Stable means ORM 0.45.4 and Kit 0.31.11 with node-postgres. Preview means 1.0.0-rc.6.

> [!ai] Verified
> Questions refer to the linked lessons and their checks on PostgreSQL 19.0 and TypeScript 7.1.2. Hosted services, deployment choices and workload estimates are discussion cases.

## Easy

### Q1 · easy · Can you generate SQL with no production URL?

> [!success]- Answer
> **Short answer** — Generation needs the model, dialect and previous snapshots. It does not need to contact production.
>
> **Why** — Configuration code can itself demand a URL. Keep pure generation independent of runtime connection initialization. Check scripts before running them in CI.
>
> **Learn it** — [[Drizzle Kit Configuration#Two inputs]]

### Q2 · easy · Why commit SQL and snapshots together?

> [!success]- Answer
> **Short answer** — SQL describes the transition. Snapshots provide the next comparison base. The application declaration describes the desired end state.
>
> **Why** — The database migration journal separately records what ran. Losing a local snapshot and deleting a database journal have different failure modes.
>
> **Learn it** — [[Drizzle Kit Generate and Migrate#Three records]]

### Q3 · easy · What does push leave out of a normal generated workflow?

> [!success]- Answer
> **Short answer** — It can change the live schema without producing a reviewed, replayable migration chain.
>
> **Why** — Use a disposable branch database for iteration. Reconcile the final model with versioned history before promoting anything.
>
> **Learn it** — [[Drizzle Kit Push and Pull#Direction]]

## Medium

### Q4 · medium · How do you avoid managing unrelated tables? #level/mid

> [!success]- Answer
> **Short answer** — Specify schemaFilter and tablesFilter where supported. Inspect extension-owned objects and use extensionsFilters for supported exclusions.
>
> **Why** — The declaration path, database namespaces and live object filters serve different purposes. Verify defaults again when upgrading to the preview, especially expanded schema scope.
>
> **Learn it** — [[Drizzle Kit Configuration#Scope filters]]

### Q5 · medium · Kit asks whether a column was renamed. What evidence decides? #level/mid

> [!success]- Answer
> **Short answer** — Check the intended business meaning and whether old values must survive.
>
> **Why** — A drop and add can lose data. A rename preserves values but can break old clients. Inspect generated SQL and test an upgrade on populated rows.
>
> **Learn it** — [[Drizzle Kit Generate and Migrate#Rename or replace]]

### Q6 · medium · What would you compare after pulling a legacy schema? #level/mid

> [!success]- Answer
> **Short answer** — Compare columns, defaults, constraint ordering, foreign keys, indexes, views and policies with the original catalog.
>
> **Why** — Check identifier casing and unsupported expressions manually. Review reconstructed relations and avoid assuming they encode application authorization.
>
> **Learn it** — [[Drizzle Kit Push and Pull#Catalog review]]

## Hard

### Q7 · hard · What should vary between staging and production? #level/senior

> [!success]- Answer
> **Short answer** — Usually credentials and deployment controls. Promote the same reviewed SQL history to both.
>
> **Why** — Use --config for separate files. Review migrations.table and migrations.schema before changing the journal. Casing, breakpoints, introspection options, role management and driver overrides can alter generated output or deployment behavior.
>
> **Learn it** — [[Drizzle Kit Configuration#Environments]]

### Q8 · hard · How do you introduce a required column without breaking old instances? #level/senior

> [!success]- Answer
> **Short answer** — Expand with a compatible field or default, deploy compatible writers, backfill in bounded batches, verify, then enforce the constraint.
>
> **Why** — Contract only after old code is gone. Keep one deployment owner for migration execution. A journal does not guarantee low lock time or reversible data changes.
>
> **Learn it** — [[Drizzle Kit Generate and Migrate#Rolling deploy]]

### Q9 · hard · A push wants to truncate a table for a constraint you believe exists. What now? #level/senior

> [!success]- Answer
> **Short answer** — Stop before confirmation. Inspect pg_get_constraintdef and index definitions against both the pulled and original declarations.
>
> **Why** — Reproduce on a copy. Check the actual data for violations. A different column order can change index utility even when uniqueness covers the same pairs. Never assume a destructive prompt is harmless.
>
> **Learn it** — [[Drizzle Kit Push and Pull#Suspicious diff]]

## Expert

### Q10 · expert · Why review schemaFilter before upgrading Kit? #level/senior

> [!success]- Answer
> **Short answer** — The RC can manage more schemas by default than the stable workflow expected.
>
> **Why** — Explicitly scope the intended namespaces and compare the diff against a disposable clone. A larger discovery set can introduce changes outside the job board.
>
> **Learn it** — [[Drizzle Kit Configuration#Namespace changes]]

### Q11 · expert · A migration stopped after an error. Is it safe to run again immediately? #level/senior

> [!success]- Answer
> **Short answer** — Inspect transaction boundaries, actual catalog state and recorded history before deciding.
>
> **Why** — Operations outside a transaction may already have changed state. Rehearse a forward repair on a copy and ensure the next run cannot duplicate a data change.
>
> **Learn it** — [[Drizzle Kit Generate and Migrate#Failed deployment]]

### Q12 · expert · How should the first pull be treated when onboarding an existing service? #level/senior

> [!success]- Answer
> **Short answer** — Keep generated baseline artifacts for review and decide how the existing deployment will be recognized.
>
> **Why** — Test initialization on an empty database and adoption on a populated copy separately. Avoid blindly marking pending migrations applied.
>
> **Learn it** — [[Drizzle Kit Push and Pull#Adoption]]

> [!lesson-nav] Drizzle ORM Interview · 9 of 11
> [[Drizzle ORM Interview - Query Composition|← Previous]] · [[_Drizzle ORM Interview|Interview map]] · [[Drizzle ORM Interview - Release Operations|Next → Release Operations]]
