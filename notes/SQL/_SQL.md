---
type: map
status: draft
sources: ["[[src 2026-12-15 sql language and queries]]", "[[src 2026-11-29 sql docs]]"]
created: 2026-11-29
updated: 2026-12-15
verified:
review_after: 2027-05-29
generated_by: "claude-opus-5-5 · high · Claude Code (T3 Code)"
aliases: [SQL, SQL map]
tags: [enriched, sql, database, postgresql, drizzle]
---

# SQL

> [!abstract] What this topic is
> SQL is the language of relational databases: tables, keys and constraints that protect data, plus queries that join and summarise it. These notes are written in raw SQL on **PostgreSQL 19.0** (2026-11), with standard and PostgreSQL-only syntax marked, and the original lessons are mirrored briefly in Drizzle (drizzle-orm 1.0.0-rc.6).
> By the end you can model the job board's database, query it for the dashboard, keep it correct under concurrency, and change it without downtime.

## The running example

**The job board's database** (`packages/db` in [[_Job Board|Job Board]]): `companies`, `users`, `jobs`, `applications`, `tags`, plus the join tables `job_tags` and `saved_jobs`.
This topic adds `candidate_profiles` (a 1:1 example) and `application_experiences` (the application's past jobs as rows).
Every note builds on the same seeded data: 3 companies, 6 jobs, 6 applications. The full schema is in [[SQL Tables and Keys]] and [[SQL Relationships]].

## Learn in three passes

Follow one question through the job board. How many applications does each job have, and what happens when two recruiters act at once?

1. **Junior · Predict the rows.** Start with [[SQL Overview]], [[SQL Tables and Keys]], [[SQL Joins]] and [[SQL Aggregation]]. Draw one job with two applicants and another with none. Predict both counts after a left join, then check your answer in [[SQL Aggregation#How it works]]. Try the easy questions in [[SQL Interview - Integrity and Relationships]].
2. **Mid · Build the report.** Add [[SQL Window Functions]] and [[SQL Ordering and Pagination]]. Rank jobs by application count and return the next page when two jobs tie. You’re ready when you can explain why their ranks can match while their cursor positions differ. Try [[SQL Interview - Reporting]] and [[SQL Interview - Delivery and Writes]].
3. **Senior · Defend a decision.** Read [[SQL Constraints]], [[SQL Indexes]] and [[SQL Transactions and Isolation]]. Two recruiters each see no offers and choose different applicants. Explain why the count alone cannot enforce the limit. Compare the options in [[SQL Transactions and Isolation#5. Three ways to protect "one offer per job"]], then run [[PostgreSQL Serializable Transactions and Retries#Reproduce write skew]]. Try Q7 and Q11 in [[SQL Interview - Serving and Change]].

## The journey

```mermaid
flowchart TB
  subgraph model["Model"]
    A["SQL Overview"] --> B["SQL Tables and Keys"] --> C["SQL Normalization"]
    C --> D["SQL Constraints"] --> E["SQL Relationships"]
  end
  subgraph query["Query"]
    F["SQL Joins"] --> G["SQL Aggregation"] --> H["SQL Subqueries and CTEs"]
  end
  subgraph run["Run it in production"]
    I["SQL Indexes"] --> J["SQL Transactions and Isolation"] --> K["SQL Migrations"]
  end
  E --> F
  H --> L["SQL Window Functions"] --> M["SQL Ordering and Pagination"] --> I
  F --> N["SQL Set Operations"] --> G
  E --> O["SQL Nulls and Predicates"] --> P["SQL Types and Expressions"] --> F
  J --> Q["SQL Data Modification"] --> R["SQL Merge and Upserts"] --> K
  G --> S["SQL Views and Materialized Views"]
  class L,M,N,O,P,Q,R,S internal-link
  class A,B,C,D,E,F,G,H,I,J,K internal-link
```
*Click a box to open that note. Read left to right: model the data, ask questions of it, then keep it fast, correct and changeable.*

## Reading order

| # | Note | You'll learn | The job board gets… |
|---|---|---|---|
| 1 | [[SQL Overview]] | tables, statement families, standard vs dialect | the domain as tables |
| 2 | [[SQL Tables and Keys]] | `CREATE TABLE`, types, identity, primary and foreign keys | `companies` and `jobs` with real ids |
| 3 | [[SQL Normalization]] | 1NF, 2NF, 3NF, deliberate denormalization | tags and company facts in the right tables |
| 4 | [[SQL Constraints]] | NOT NULL, CHECK, UNIQUE, FK actions | salary ranges, one application per job, safe deletes |
| 5 | [[SQL Relationships]] | 1:1, 1:n, n:m join tables, Drizzle relations | profiles, jobs per company, job tags |
| 6 | [[SQL Joins]] | inner, left, anti joins, ON vs WHERE | the job list and the admin company list |
| 7 | [[SQL Aggregation]] | GROUP BY, HAVING, FILTER, fan-out | applications per job, salary stats, trending tags |
| 8 | [[SQL Subqueries and CTEs]] | scalar, EXISTS, NOT IN trap, WITH, recursive | "above average" jobs, the company funnel |
| 9 | [[SQL Indexes]] | B-tree, composite, partial, expression, EXPLAIN | a fast "newest open jobs" page |
| 10 | [[SQL Transactions and Isolation]] | atomicity, isolation levels, retries, locks | safe apply, and "one offer per job" under concurrency |
| 11 | [[SQL Migrations]] | up/down, locks, expand-contract, drizzle-kit | `remote` → `work_mode` with zero downtime |

## Query and write extensions

| After | Lesson | Decision |
|---|---|---|
| Constraints | [[SQL Nulls and Predicates]] | Which rows survive an unknown comparison? |
| Predicates | [[SQL Types and Expressions]] | Is zero different from a missing rate? |
| Joins | [[SQL Set Operations]] | Do duplicate events matter? |
| Aggregation | [[SQL Window Functions]] | Rank without collapsing jobs |
| Windows | [[SQL Ordering and Pagination]] | Carry the full sort tuple |
| Aggregation | [[SQL Views and Materialized Views]] | Choose a freshness contract |
| Isolation | [[SQL Data Modification]] | Check the state at write time |
| Writes | [[SQL Merge and Upserts]] | Reconcile a feed or arbitrate one key |

## Standard vs PostgreSQL at a glance

| Standard SQL | PostgreSQL-only (used in these notes) |
|---|---|
| `START TRANSACTION`, `FETCH FIRST n ROWS ONLY`, `MERGE`, `GENERATED AS IDENTITY`, `varchar` | `BEGIN`, `LIMIT`, `ON CONFLICT`, `RETURNING`, `serial`, `text`, `timestamptz` |
| constraints, joins, `GROUP BY`/`HAVING`, subqueries, `WITH [RECURSIVE]` | `NULLS NOT DISTINCT`, `EXCLUDE`, `WITH … MATERIALIZED`, DML inside `WITH`, `FOR UPDATE` in plain SELECT |
| *(nothing about indexes)* | all of `CREATE INDEX`, `CONCURRENTLY`, `NOT VALID` / `VALIDATE CONSTRAINT`, `lock_timeout` |

Each item is cited in its note.

## Practice

Start with [[SQL What Is New]] to review the release-specific examples.

| Kind | Note | Trains |
|---|---|---|
| Interview | [[_SQL Interview\|SQL interview bank]] | 72 questions, easy → expert | — |

## Used by and related

- [[src 2026-11-29 sql docs|Drizzle ORM sources]]: the original TypeScript mirrors, with their tested versions
- [[_PostgreSQL|PostgreSQL]]: server behavior, index choices, concurrency and recovery
- [[_Zod|Zod]]: app-side validation, which constraints back up
- [[_Job Board|Job Board]]: the domain model and the `packages/db` folder
- psycopg (Python PostgreSQL driver, used only to verify concurrency demos): *no topic yet*

## Coverage

- 2026-12-15 · 19 lessons on relational design, reporting and changes under concurrency. [[SQL What Is New]] tracks the PostgreSQL 19.0 baseline. The earlier Drizzle examples retain their original versions. Other database dialects are outside this pass.
- Server behavior and operations continue in [[_PostgreSQL|PostgreSQL]].

## History

- Until 2026-12-15 the gap list described temporal tables as new in 19. Temporal constraints arrived in 18. Release 19 added a documentation section. See [[src 2026-12-15 sql language and queries]].

> [!lesson-nav] SQL
> [[Auth Concepts Capstone - Job Board Token API|← Previous]] · [[index|All topics]] · [[SQL Overview|Next → Overview]]
