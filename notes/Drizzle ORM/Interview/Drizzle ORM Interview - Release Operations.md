---
type: interview
status: draft
sources: ["[[src 2026-12-20 drizzle release operations]]", "[[src 2026-12-20 drizzle releases and lab]]"]
created: 2026-12-20
updated: 2026-12-20
verified:
review_after: 2027-06-20
generated_by: "gpt-6.3-astra · medium · Codex (T3 Code)"
levels: [junior, mid, senior]
aliases: []
tags: [drizzle, enriched, interview]
topics: ["[[_Drizzle ORM]]"]
lessons: ["[[Drizzle Team Migrations]]", "[[Drizzle Studio and Schema Checks]]"]
questions: 12
---

# Drizzle ORM Interview - Release Operations

> [!abstract] Release Operations on the job board
> Start with [[Drizzle Team Migrations]] · [[Drizzle Studio and Schema Checks]]. Answer aloud, then open the explanation and retry the linked example.

> [!tip] Assume the initial fixture unless the question changes it
> Core owns Rust (open, two slots), QA (closed) and Web (open). Design has no jobs. Stable means ORM 0.45.4 and Kit 0.31.11 with node-postgres. Preview means 1.0.0-rc.6.

> [!ai] Verified
> Questions refer to the linked lessons and their checks on PostgreSQL 19.0 and TypeScript 7.1.2. Hosted services, deployment choices and workload estimates are discussion cases.

## Easy

### Q1 · easy · When do you need a custom migration?

> [!success]- Answer
> **Short answer** — When a data change, special expression or operational transition cannot be inferred from the declaration diff.
>
> **Why** — Generate an empty migration with --custom and a descriptive --name. Keep it ordered with the schema changes that make it possible.
>
> **Learn it** — [[Drizzle Team Migrations#Custom change]]

### Q2 · easy · What is drizzle-kit check for?

> [!success]- Answer
> **Short answer** — It examines generated migration history for consistency.
>
> **Why** — Run it after merging migration changes. A passing result cannot prove that a backfill is correct.
>
> **Learn it** — [[Drizzle Studio and Schema Checks#History check]]

### Q3 · easy · Does drizzle-kit up run pending application SQL?

> [!success]- Answer
> **Short answer** — It upgrades Kit’s snapshot format for supported version changes.
>
> **Why** — Check the required version transition, back up history and inspect the metadata diff. Use migrate for database application.
>
> **Learn it** — [[Drizzle Team Migrations#Snapshot upgrade]]

## Medium

### Q4 · medium · How does export differ from generate? #level/mid

> [!success]- Answer
> **Short answer** — Export prints SQL representing the declared schema. Generate creates a transition using prior snapshots.
>
> **Why** — Use export for a review of the intended shape. Do not run a full CREATE script as a substitute for an upgrade.
>
> **Learn it** — [[Drizzle Studio and Schema Checks#Schema export]]

### Q5 · medium · Two files have distinct names. Can they still conflict? #level/mid

> [!success]- Answer
> **Short answer** — Yes. Both may descend from one snapshot and independently change the same column.
>
> **Why** — Review history and semantic dependencies in addition to filenames. Check the merged declaration against the intended final schema.
>
> **Learn it** — [[Drizzle Team Migrations#Shared base]]

### Q6 · medium · How should a developer inspect a shared database in Studio? #level/mid

> [!success]- Answer
> **Short answer** — Use an authorized development target, narrow privileges and a local binding.
>
> **Why** — Studio can modify data if its database role permits it. Avoid sharing credentials, exposing the connection service or enabling unnecessary query logging.
>
> **Learn it** — [[Drizzle Studio and Schema Checks#Studio access]]

## Hard

### Q7 · hard · How would you repair an unapplied branch after another migration merges? #level/senior

> [!success]- Answer
> **Short answer** — Preserve any handwritten intent, update the base, then regenerate only unpublished work against the accepted history.
>
> **Why** — Review rename decisions again and replay from both empty and populated states. Never discard a migration that another environment has already applied.
>
> **Learn it** — [[Drizzle Team Migrations#Unpublished work]]

### Q8 · hard · History passes but a request reports a missing column. What is the first comparison? #level/senior

> [!success]- Answer
> **Short answer** — Check the actual database, role and namespace used by the process against the migration target.
>
> **Why** — Then inspect the journal and catalog. A successful deployment to another schema cannot fix the caller’s search path.
>
> **Learn it** — [[Drizzle Studio and Schema Checks#False assurance]]

### Q9 · hard · What changes if both branches have already shipped? #level/senior

> [!success]- Answer
> **Short answer** — Inventory what actually ran in each environment before planning a forward reconciliation.
>
> **Why** — Avoid rewriting shared files or deleting journal entries to silence divergence. Test a recovery path for each observed starting state.
>
> **Learn it** — [[Drizzle Team Migrations#Diverged environments]]

## Expert

### Q10 · expert · What does testing only a fresh database fail to exercise? #level/senior

> [!success]- Answer
> **Short answer** — Existing data, upgrade ordering, incompatible old writers and production lock behavior.
>
> **Why** — Replay migrations from a populated prior version. Assert counts, required values and application reads with realistic roles before deciding that rollout is safe.
>
> **Learn it** — [[Drizzle Studio and Schema Checks#Rollback rehearsal]]

### Q11 · expert · Should a large rewrite run in one migration transaction? #level/senior

> [!success]- Answer
> **Short answer** — Measure locks, WAL growth and rollback cost first. A separate resumable job may fit better.
>
> **Why** — Use a stable progress key, small idempotent batches and a final verification query. Keep old and new readers compatible until enforcement is safe.
>
> **Learn it** — [[Drizzle Team Migrations#Long backfill]]

### Q12 · expert · Which evidence would justify approving a risky unique index? #level/senior

> [!success]- Answer
> **Short answer** — Inspect duplicate groups and null behavior, generated DDL and measured lock impact on a representative copy.
>
> **Why** — Check whether the chosen migration runner can perform the index build in its required transaction context. Define remediation for a failed build before rollout.
>
> **Learn it** — [[Drizzle Studio and Schema Checks#Review evidence]]

> [!lesson-nav] Drizzle ORM Interview · 10 of 11
> [[Drizzle ORM Interview - Kit Workflows|← Previous]] · [[_Drizzle ORM Interview|Interview map]] · [[Drizzle ORM Interview - Production Data|Next → Production Data]]
