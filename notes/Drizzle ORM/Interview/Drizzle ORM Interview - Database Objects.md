---
type: interview
status: draft
sources: ["[[src 2026-12-20 drizzle database objects]]", "[[src 2026-12-20 drizzle releases and lab]]"]
created: 2026-12-20
updated: 2026-12-20
verified:
review_after: 2027-06-20
generated_by: "gpt-6.3-astra · medium · Codex (T3 Code)"
levels: [junior, mid, senior]
aliases: []
tags: [drizzle, enriched, interview]
topics: ["[[_Drizzle ORM]]"]
lessons: ["[[Drizzle Constraints and Indexes]]", "[[Drizzle Schemas and Sequences]]", "[[Drizzle Views]]", "[[Drizzle Row Level Security]]"]
questions: 12
---

# Drizzle ORM Interview - Database Objects

> [!abstract] Database Objects on the job board
> Start with [[Drizzle Constraints and Indexes]] · [[Drizzle Schemas and Sequences]] · [[Drizzle Views]] · [[Drizzle Row Level Security]]. Answer aloud, then open the explanation and retry the linked example.

> [!tip] Assume the initial fixture unless the question changes it
> Core owns Rust (open, two slots), QA (closed) and Web (open). Design has no jobs. Stable means ORM 0.45.4 and Kit 0.31.11 with node-postgres. Preview means 1.0.0-rc.6.

> [!ai] Verified
> Questions refer to the linked lessons and their checks on PostgreSQL 19.0 and TypeScript 7.1.2. Hosted services, deployment choices and workload estimates are discussion cases.

## Easy

### Q1 · easy · Why keep id as well as unique(team_id,title)?

> [!success]- Answer
> **Short answer** — The ID stays stable through a title edit. The pair enforces a separate business rule.
>
> **Why** — Use a composite primary key for a junction where the pair itself identifies a link. Reference composite keys with aligned foreignKey columns and foreignColumns.
>
> **Learn it** — [[Drizzle Constraints and Indexes#Identity choices]]

### Q2 · easy · What does a PostgreSQL schema add to a table name?

> [!success]- Answer
> **Short answer** — It identifies a namespace within one database.
>
> **Why** — Explicit qualification avoids relying on the session search path. It does not grant privileges or create a separate connection.
>
> **Learn it** — [[Drizzle Schemas and Sequences#Object names]]

### Q3 · easy · Why give a computed view expression an alias?

> [!success]- Answer
> **Short answer** — Downstream queries need an addressable column name.
>
> **Why** — A TypeScript object key alone may not name a SQL expression. Give raw expressions a stable SQL alias and check the generated DDL.
>
> **Learn it** — [[Drizzle Views#View contract]]

## Medium

### Q4 · medium · How do USING and WITH CHECK differ? #level/mid

> [!success]- Answer
> **Short answer** — USING selects existing rows a command may target. WITH CHECK validates proposed new rows.
>
> **Why** — An update can need both. A read policy alone does not authorize inserts. Enabled RLS with no applicable policy defaults to denying ordinary row access.
>
> **Learn it** — [[Drizzle Row Level Security#Two tests]]

### Q5 · medium · Can Rust and rust coexist under this constraint? #level/mid

> [!success]- Answer
> **Short answer** — With the ordinary case-sensitive comparison they can. A case-insensitive rule needs matching normalization.
>
> **Why** — Consider a unique expression index on team and lower(title). Nullable fields may allow repeated nulls unless nullsNotDistinct is intended. Match the conflict target to the enforced rule.
>
> **Learn it** — [[Drizzle Constraints and Indexes#Matching keys]]

### Q6 · medium · What settings matter when a revision counter approaches its upper bound? #level/mid

> [!success]- Answer
> **Short answer** — Review startWith, increment, minValue, maxValue, cache and cycle.
>
> **Why** — Cycling can reuse numbers while older rows still exist. Raise capacity or migrate to a larger representation before exhaustion.
>
> **Learn it** — [[Drizzle Schemas and Sequences#Counter controls]]

## Hard

### Q7 · hard · Why choose pgMaterializedView for an expensive daily report? #level/senior

> [!success]- Answer
> **Short answer** — It stores query results so repeated reads can avoid recomputing the full report.
>
> **Why** — The cost moves to refresh and storage. Decide how stale the report may become. A view created with no data needs a refresh before reading.
>
> **Learn it** — [[Drizzle Views#Refresh cost]]

### Q8 · hard · Why might a local administrator see every team? #level/senior

> [!success]- Answer
> **Short answer** — Superusers and BYPASSRLS roles bypass policies. Owners normally bypass them too.
>
> **Why** — Verify with the real restricted application role and test disallowed writes. FORCE ROW LEVEL SECURITY can subject an owner to policies, subject to privileged bypass.
>
> **Learn it** — [[Drizzle Row Level Security#Ownership trap]]

### Q9 · hard · Why keep team_feed when one_title already begins with team_id? #level/senior

> [!success]- Answer
> **Short answer** — The next field controls order within a team. One index orders titles, the other orders IDs.
>
> **Why** — Compare EXPLAIN on representative data. Consider partial indexes with where for selective predicates, using for the access method and concurrently for supported online builds. Account for write cost and transaction restrictions.
>
> **Learn it** — [[Drizzle Constraints and Indexes#Index budget]]

## Expert

### Q10 · expert · Can you infer commit order from a sequence? #level/senior

> [!success]- Answer
> **Short answer** — No. Allocation and commit are separate events. Aborted writers can leave gaps.
>
> **Why** — Use identity or a nextval default to allocate IDs. If a gapless business ledger is mandatory, coordinate finalization separately and measure its contention.
>
> **Learn it** — [[Drizzle Schemas and Sequences#Ordering guarantees]]

### Q11 · expert · Could a dashboard refresh without blocking all readers? #level/senior

> [!success]- Answer
> **Short answer** — Consider refreshMaterializedView(view).concurrently() for a populated view with a suitable unique index.
>
> **Why** — Verify eligibility and schedule one refresh at a time. Concurrent refresh has overhead. A live vacancy count may need a direct query instead.
>
> **Learn it** — [[Drizzle Views#Concurrent refresh]]

### Q12 · expert · Why can a session-wide tenant setting leak between requests? #level/senior

> [!success]- Answer
> **Short answer** — A pool can lend the same session to different users. A persistent setting survives checkout boundaries.
>
> **Why** — Set the verified context locally inside the transaction on tx. Test missing, empty and malformed settings. Permissive policies combine with OR and restrictive ones with AND. Audit views and owner privileges separately.
>
> **Learn it** — [[Drizzle Row Level Security#Pooled identity]]

> [!lesson-nav] Drizzle ORM Interview · 3 of 11
> [[Drizzle ORM Interview - Schema Types|← Previous]] · [[_Drizzle ORM Interview|Interview map]] · [[Drizzle ORM Interview - Reading Rows|Next → Reading Rows]]
