---
type: map
status: draft
sources: ["[[src 2026-11-29 sql docs]]"]
created: 2026-11-29
updated: 2026-11-29
verified:
review_after: 2027-05-29
generated_by: "claude-opus-5-5 · high · Claude Code (T3 Code)"
aliases: [SQL, SQL map]
tags: [sql, database, postgresql, drizzle]
---

# SQL

> [!abstract] What this topic is
> SQL is the language of relational databases: tables, keys and constraints that protect data, plus queries that join and summarise it. These notes are written in raw SQL on **PostgreSQL 19.0** (2026-11), with standard and PostgreSQL-only syntax marked, and each one is mirrored briefly in Drizzle (drizzle-orm 1.0.0-rc.6).
> By the end you can model the job board's database, query it for the dashboard, keep it correct under concurrency, and change it without downtime.

## The running example

**The job board's database** (`packages/db` in [[_Job Board|Job Board]]): `companies`, `users`, `jobs`, `applications`, `tags`, plus the join tables `job_tags` and `saved_jobs`.
This topic adds `candidate_profiles` (a 1:1 example) and `application_experiences` (the application's past jobs as rows).
Every note builds on the same seeded data: 3 companies, 6 jobs, 6 applications. The full schema is in [[SQL Tables and Keys]] and [[SQL Relationships]].

## The journey

```mermaid
flowchart LR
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
  H --> I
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

## Standard vs PostgreSQL at a glance

| Standard SQL | PostgreSQL-only (used in these notes) |
|---|---|
| `START TRANSACTION`, `FETCH FIRST n ROWS ONLY`, `MERGE`, `GENERATED AS IDENTITY`, `varchar` | `BEGIN`, `LIMIT`, `ON CONFLICT`, `RETURNING`, `serial`, `text`, `timestamptz` |
| constraints, joins, `GROUP BY`/`HAVING`, subqueries, `WITH [RECURSIVE]` | `NULLS NOT DISTINCT`, `EXCLUDE`, `WITH … MATERIALIZED`, DML inside `WITH`, `FOR UPDATE` in plain SELECT |
| *(nothing about indexes)* | all of `CREATE INDEX`, `CONCURRENTLY`, `NOT VALID` / `VALIDATE CONSTRAINT`, `lock_timeout` |

Each item is cited in its note.

## Practice

Coming next: no scenario or capstone yet.

| Kind | Note | Trains |
|---|---|---|
| — | none yet | — |

## Used by and related

- [[_Drizzle ORM|Drizzle ORM]]: the TypeScript mirror in every note
- [[_PostgreSQL|PostgreSQL]]: the dialect in depth (MVCC, index types, extensions such as pgvector)
- [[_Zod|Zod]]: app-side validation, which constraints back up
- [[_Job Board|Job Board]]: the domain model and the `packages/db` folder
- psycopg (Python PostgreSQL driver, used only to verify concurrency demos): *no topic yet*

## Not covered yet

Window functions · views and materialized views · `MERGE` and upserts in depth · `EXPLAIN ANALYZE` in depth · explicit locking and advisory locks · partitioning · row-level security · full-text search · JSON columns · deferrable constraints · temporal tables (new in PostgreSQL 19) · other dialects (MySQL, SQLite)

Source: [[src 2026-11-29 sql docs]]
