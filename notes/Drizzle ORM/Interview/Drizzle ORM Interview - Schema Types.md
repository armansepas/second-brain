---
type: interview
status: draft
sources: ["[[src 2026-12-20 drizzle schema types]]", "[[src 2026-12-20 drizzle releases and lab]]"]
created: 2026-12-20
updated: 2026-12-20
verified:
review_after: 2027-06-20
generated_by: "gpt-6.3-astra · medium · Codex (T3 Code)"
levels: [junior, mid, senior]
aliases: []
tags: [drizzle, enriched, interview]
topics: ["[[_Drizzle ORM]]"]
lessons: ["[[Drizzle Schema Declarations]]", "[[Drizzle PostgreSQL Column Types]]", "[[Drizzle Defaults and Generated Columns]]", "[[Drizzle Custom Types]]"]
questions: 12
---

# Drizzle ORM Interview - Schema Types

> [!abstract] Schema Types on the job board
> Start with [[Drizzle Schema Declarations]] · [[Drizzle PostgreSQL Column Types]] · [[Drizzle Defaults and Generated Columns]] · [[Drizzle Custom Types]]. Answer aloud, then open the explanation and retry the linked example.

> [!tip] Assume the initial fixture unless the question changes it
> Core owns Rust (open, two slots), QA (closed) and Web (open). Design has no jobs. Stable means ORM 0.45.4 and Kit 0.31.11 with node-postgres. Preview means 1.0.0-rc.6.

> [!ai] Verified
> Questions refer to the linked lessons and their checks on PostgreSQL 19.0 and TypeScript 7.1.2. Hosted services, deployment choices and workload estimates are discussion cases.

## Easy

### Q1 · easy · Why can an insert omit open while a selected job has a Boolean?

> [!success]- Answer
> **Short answer** — Use typeof jobs.$inferInsert for the write shape and typeof jobs.$inferSelect for a complete read.
>
> **Why** — A non-null column with a database default can be omitted when inserting. A partial projection still has its own narrower result type.
>
> **Learn it** — [[Drizzle Schema Declarations#Two models]]

### Q2 · easy · Which type fits a posted instant and which fits an application deadline date?

> [!success]- Answer
> **Short answer** — Use timestamp with time zone for an instant and date for a calendar day.
>
> **Why** — Date mode yields JavaScript Date where supported. String mode leaves parsing to you. Time and interval model clock values and durations. A PostgreSQL array groups same-type values. An empty array and SQL NULL carry different meanings.
>
> **Learn it** — [[Drizzle PostgreSQL Column Types#Time and arrays]]

### Q3 · easy · When should you use a database default instead of $defaultFn?

> [!success]- Answer
> **Short answer** — Use a database default when every writer must receive the same behavior.
>
> **Why** — $defaultFn and $onUpdateFn are ORM runtime hooks. They do not install database triggers. A direct SQL writer bypasses them.
>
> **Learn it** — [[Drizzle Defaults and Generated Columns#Three clocks]]

## Medium

### Q4 · medium · Which function runs when sending a custom value to the driver? #level/mid

> [!success]- Answer
> **Short answer** — toDriver converts the application value to the agreed wire representation.
>
> **Why** — fromDriver handles the opposite direction. A type assertion alone performs neither conversion.
>
> **Learn it** — [[Drizzle Custom Types#One conversion]]

### Q5 · medium · Which name belongs in values, teamId or team_id? #level/mid

> [!success]- Answer
> **Short answer** — Use the TypeScript key teamId. The builder resolves it to team_id.
>
> **Why** — With an inferred snake_case policy align Kit and the runtime. Inspect a diff before changing casing on an existing table because physical names may change.
>
> **Learn it** — [[Drizzle Schema Declarations#Naming policy]]

### Q6 · medium · Why does the identifier 9007199254740993 break a number-based client? #level/mid

> [!success]- Answer
> **Short answer** — It exceeds JavaScript’s safe integer range. Use bigint mode or transport decimal strings.
>
> **Why** — Test round trips at the boundary, including JSON serialization. BigInt needs an explicit JSON representation. Decimal money also needs a deliberate scale and rounding policy.
>
> **Learn it** — [[Drizzle PostgreSQL Column Types#Range and representation]]

## Hard

### Q7 · hard · How do always and by-default identity differ when importing old IDs? #level/senior

> [!success]- Answer
> **Short answer** — A by-default identity accepts an explicit value. An always identity normally rejects it unless explicitly overridden.
>
> **Why** — Use generatedAlwaysAsIdentity or generatedByDefaultAsIdentity on supported integer builders. Check the underlying sequence after an explicit-ID import to avoid later collisions.
>
> **Learn it** — [[Drizzle Defaults and Generated Columns#Identity policy]]

### Q8 · hard · How do you vary a custom type’s length across columns? #level/senior

> [!success]- Answer
> **Short answer** — Declare a config type and read it in dataType(config). Use configRequired when omission is invalid.
>
> **Why** — Validate the configured length before constructing type SQL. The declared notNull and default flags must agree with the actual builder behavior.
>
> **Learn it** — [[Drizzle Custom Types#Configurable types]]

### Q9 · hard · Kit generated a drop for a table still used by the app. What should you inspect? #level/senior

> [!success]- Answer
> **Short answer** — Check schema globs, named exports and the selected config before applying anything.
>
> **Why** — A table reachable by runtime imports can be absent from Kit’s model. For multi-file schemas verify the complete export set against the previous snapshot.
>
> **Learn it** — [[Drizzle Schema Declarations#Discovery]]

## Expert

### Q10 · expert · Does a typed JSONB preferences object enforce the shape of every stored document? #level/senior

> [!success]- Answer
> **Short answer** — No. $type narrows TypeScript usage, while runtime validation and database checks protect other writers.
>
> **Why** — Choose jsonb for queryable documents, normalized tables for keys and joins, pgEnum for a database vocabulary and text enum hints for inference only. UUID, inet/cidr, MAC addresses, point and line carry specialized semantics. Check installed exports before copying newer binary or extension types.
>
> **Learn it** — [[Drizzle PostgreSQL Column Types#Specialized fields]]

### Q11 · expert · Why might a generated search expression be rejected? #level/senior

> [!success]- Answer
> **Short answer** — A stored generation expression needs permitted immutable operations on the current row.
>
> **Why** — Inspect generated SQL and function volatility. A same-row normalization may fit. A changing lookup from another table needs a query, maintained projection or separate refresh strategy.
>
> **Learn it** — [[Drizzle Defaults and Generated Columns#Derived search]]

### Q12 · expert · A driver upgrade now returns a parsed value. What must you retest? #level/senior

> [!success]- Answer
> **Short answer** — Test actual driver results and ORM reads separately. A decoder expecting text can fail on an already parsed value.
>
> **Why** — Compare prepared, ordinary and raw queries. RC codecs introduce cast and normalization stages. Audit driver overrides before retaining an older workaround.
>
> **Learn it** — [[Drizzle Custom Types#Driver changes]]

> [!lesson-nav] Drizzle ORM Interview · 2 of 11
> [[Drizzle ORM Interview - Connections|← Previous]] · [[_Drizzle ORM Interview|Interview map]] · [[Drizzle ORM Interview - Database Objects|Next → Database Objects]]
