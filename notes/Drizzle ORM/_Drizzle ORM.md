---
type: map
status: draft
sources: ["[[src 2026-12-20 drizzle releases and lab]]", "[[src 2026-12-20 drizzle connections]]", "[[src 2026-12-20 drizzle schema types]]", "[[src 2026-12-20 drizzle database objects]]", "[[src 2026-12-20 drizzle reading rows]]", "[[src 2026-12-20 drizzle reports]]", "[[src 2026-12-20 drizzle relations]]", "[[src 2026-12-20 drizzle writes]]", "[[src 2026-12-20 drizzle query composition]]", "[[src 2026-12-20 drizzle kit workflows]]", "[[src 2026-12-20 drizzle release operations]]", "[[src 2026-12-20 drizzle production data]]"]
created: 2026-12-20
updated: 2026-12-20
verified:
review_after: 2027-06-20
generated_by: "gpt-6.3-astra · medium · Codex (T3 Code)"
levels: [junior, mid, senior]
aliases: ["Drizzle ORM"]
tags: [drizzle, enriched]
---

# Drizzle ORM

> [!abstract] A job board from schema to deployment
> Start with the title on a job card. Follow that value from a PostgreSQL column to a typed response, then protect the final opening against two simultaneous applicants. The stable course uses Drizzle ORM 0.45.4, Kit 0.31.11 and PostgreSQL 19.0.[^1]

## Start here

1. Read [[Drizzle The ORM Mental Model]] for the first query. If SQL is new, first visit [[SQL Overview#1. Tables, rows, columns]] and [[_TypeScript|TypeScript]].
2. Follow [[Drizzle PostgreSQL Setup#Start with an empty database]]. Copy [[Drizzle Schema Declarations#The shared schema]] when prompted. Run the first query after loading the three listings. Expect Rust.
3. Keep the original fixture through lesson 19. Run lessons 20–23 **once, in order**, then [[Drizzle Bulk Writes#Restore the initial fixture|restore the three rows]]. Run the separate race test after the restore. Use an empty second database for push.[^1]

## The journey

### Model the data

```mermaid
flowchart TB
 A["Drizzle The ORM Mental Model"] --> B["Drizzle PostgreSQL Setup"] --> C["Drizzle Schema Declarations"] --> D["Drizzle Constraints and Indexes"] --> E["Drizzle Row Level Security"]
 class A,B,C,D,E internal-link
```
*Identify which rules run in the driver, in the ORM and in PostgreSQL.*[^1]

### Read and change rows

```mermaid
flowchart TB
 A["Drizzle Select and Projections"] --> B["Drizzle Joins and Aliases"] --> C["Drizzle Nested Queries"] --> D["Drizzle Transactions"] --> E["Drizzle Pagination"]
 class A,B,C,D,E internal-link
```
*Compare a flat join with a nested result and test a guarded write.*[^1]

### Ship changes

```mermaid
flowchart TB
 A["Drizzle Kit Configuration"] --> B["Drizzle Kit Generate and Migrate"] --> C["Drizzle Team Migrations"] --> D["Drizzle Runtime Validation"] --> E["Drizzle Serverless Performance"]
 class A,B,C,D,E internal-link
```
*Follow a schema change into a new release and measure its effect on requests.*[^1]

## Reading order

| # | Lesson | Job board task |
|---|---|---|
| 1 | [[Drizzle The ORM Mental Model]] | From a job card to SQL |
| 2 | [[Drizzle PostgreSQL Setup]] | Connect a disposable board |
| 3 | [[Drizzle Connection Lifecycle]] | Return the last connection |
| 4 | [[Drizzle Schema Declarations]] | A field has two names |
| 5 | [[Drizzle PostgreSQL Column Types]] | Pay without rounding surprises |
| 6 | [[Drizzle Defaults and Generated Columns]] | Decide who computes the value |
| 7 | [[Drizzle Custom Types]] | Own the conversion boundary |
| 8 | [[Drizzle Constraints and Indexes]] | Protect a business key |
| 9 | [[Drizzle Schemas and Sequences]] | A namespace and a counter |
| 10 | [[Drizzle Views]] | Expose the hiring feed |
| 11 | [[Drizzle Row Level Security]] | Scope a recruiter to one team |
| 12 | [[Drizzle Select and Projections]] | Choose the response fields |
| 13 | [[Drizzle Filters and Operators]] | Build a search predicate |
| 14 | [[Drizzle Joins and Aliases]] | Keep teams that have no jobs |
| 15 | [[Drizzle Grouping and Aggregates]] | Count zero correctly |
| 16 | [[Drizzle Subqueries and Set Operations]] | Combine two candidate lists |
| 17 | [[Drizzle Defining Relations]] | Connect jobs to their owners |
| 18 | [[Drizzle Nested Queries]] | One child per team |
| 19 | [[Drizzle Relational API Migration]] | Migrate one query at a time |
| 20 | [[Drizzle Inserts and Upserts]] | Let the unique key arbitrate |
| 21 | [[Drizzle Updates and Deletes]] | Close once and report what changed |
| 22 | [[Drizzle Transactions]] | Claim the last slot |
| 23 | [[Drizzle Bulk Writes]] | Import a batch without losing track |
| 24 | [[Drizzle SQL Templates]] | Bind a title containing an apostrophe |
| 25 | [[Drizzle Dynamic Queries]] | Keep mandatory filters intact |
| 26 | [[Drizzle Prepared Queries]] | Reuse a lookup shape |
| 27 | [[Drizzle Pagination]] | Continue after the last row |
| 28 | [[Drizzle Kit Configuration]] | Make the target explicit |
| 29 | [[Drizzle Kit Generate and Migrate]] | Review the transition |
| 30 | [[Drizzle Kit Push and Pull]] | Choose which side owns the truth |
| 31 | [[Drizzle Team Migrations]] | Two branches add migrations |
| 32 | [[Drizzle Studio and Schema Checks]] | Ask each tool one question |
| 33 | [[Drizzle Deterministic Seeding]] | Reproduce a failing dataset |
| 34 | [[Drizzle Runtime Validation]] | Validate a request at runtime |
| 35 | [[Drizzle Caching and Replicas]] | Read your own edit |
| 36 | [[Drizzle Serverless Performance]] | Fit the board into a connection budget |

## Practice

| Route | Lessons and exercise | Ready when | Interview |
|---|---|---|---|
| Junior | [[Drizzle PostgreSQL Setup]] → [[Drizzle Select and Projections]] → [[Drizzle Joins and Aliases#Move a predicate]] | Predict why moving a condition drops Design and recover the empty team | [[Drizzle ORM Interview - Reading Rows#Easy]] |
| Mid | [[Drizzle Nested Queries]] → [[Drizzle Relational API Migration]] → [[Drizzle Pagination#Ties]] | Keep one child per team and advance past two equal timestamps without losing rows | [[Drizzle ORM Interview - Relations#Medium]] |
| Senior | [[Drizzle Transactions#Reproduce the last-slot race]] → [[Drizzle Team Migrations]] → [[Drizzle Caching and Replicas]] | Show one successful claim, explain a stale refill and propose a safe populated upgrade | [[Drizzle ORM Interview - Writes#Hard]] · [[Drizzle ORM Interview - Release Operations#Expert]] |
| All | [[_Drizzle ORM Interview\|Interview bank]] | Explain each decision and verify it with a lesson | 132 questions |

## Coverage

2026-12-20 · First enrichment of the PostgreSQL job-board path. Each source note below maps its documentation pages to the exact lesson. [[Drizzle What Is New]] separates the stable baseline from 1.0.0-rc.6. The preview comparison runs in its own folder.[^1]

| Unit | Lessons | Source map | Interview set |
|---|---|---|---|
| Connections | 1–3 | [[src 2026-12-20 drizzle connections\|Pages]] | [[Drizzle ORM Interview - Connections\|12 questions]] |
| Schema Types | 4–7 | [[src 2026-12-20 drizzle schema types\|Pages]] | [[Drizzle ORM Interview - Schema Types\|12 questions]] |
| Database Objects | 8–11 | [[src 2026-12-20 drizzle database objects\|Pages]] | [[Drizzle ORM Interview - Database Objects\|12 questions]] |
| Reading Rows | 12–14 | [[src 2026-12-20 drizzle reading rows\|Pages]] | [[Drizzle ORM Interview - Reading Rows\|12 questions]] |
| Reports | 15–16 | [[src 2026-12-20 drizzle reports\|Pages]] | [[Drizzle ORM Interview - Reports\|12 questions]] |
| Relations | 17–19 | [[src 2026-12-20 drizzle relations\|Pages]] | [[Drizzle ORM Interview - Relations\|12 questions]] |
| Writes | 20–23 | [[src 2026-12-20 drizzle writes\|Pages]] | [[Drizzle ORM Interview - Writes\|12 questions]] |
| Query Composition | 24–27 | [[src 2026-12-20 drizzle query composition\|Pages]] | [[Drizzle ORM Interview - Query Composition\|12 questions]] |
| Kit Workflows | 28–30 | [[src 2026-12-20 drizzle kit workflows\|Pages]] | [[Drizzle ORM Interview - Kit Workflows\|12 questions]] |
| Release Operations | 31–32 | [[src 2026-12-20 drizzle release operations\|Pages]] | [[Drizzle ORM Interview - Release Operations\|12 questions]] |
| Production Data | 33–36 | [[src 2026-12-20 drizzle production data\|Pages]] | [[Drizzle ORM Interview - Production Data\|12 questions]] |

## Boundaries

The lab runs locally with node-postgres. The cache and replica exercises teach routing and freshness decisions. They do not benchmark a hosted service. Other SQL dialects, provider-specific deployment and a full preview migration are outside this route.[^1]

## Reference

[[_Job Board|Job Board]] · [[_SQL|SQL]] · [[_PostgreSQL|PostgreSQL]] · [[_Zod|Zod]] · [[Drizzle What Is New]]

[^1]: [[src 2026-12-20 drizzle releases and lab]] · [[src 2026-12-20 drizzle connections]] · [[src 2026-12-20 drizzle writes]] · [[src 2026-12-20 drizzle production data]].

> [!lesson-nav] Drizzle ORM
> [[RustJX Server Rendering|← Previous]] · [[index|All topics]] · [[Drizzle The ORM Mental Model|Next → Drizzle The ORM Mental Model]]
