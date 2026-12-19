---
type: concept
status: draft
sources: ["[[src 2026-12-15 sql language and queries]]", "[[src 2026-11-29 sql docs]]"]
created: 2026-11-29
updated: 2026-12-15
verified:
review_after: 2027-05-29
generated_by: "claude-opus-5-5 · high · Claude Code (T3 Code)"
levels: [junior, senior]
aliases: [SQL, relational database, standard SQL vs dialect]
tags: [enriched, sql, database, postgresql]
---

# SQL Overview

> [!abstract] In one breath
> SQL is the language for relational databases: data lives in **tables**, the database enforces your rules, and one query can combine and summarise many tables.
> There is an ISO standard, and every database speaks a **dialect** of it. These notes use PostgreSQL 19 and mark what's standard and what isn't.

## The story

You're building **the database of the job board**: companies post jobs, candidates apply, and admins want salary stats.
You could store each job as a JSON file. But then "no application for a job that doesn't exist" and "one application per candidate per job" become rules every piece of code must remember, and "average salary per seniority" becomes a loop you write by hand.
SQL moves those rules into the database and makes those questions one query.

## The picture

```mermaid
erDiagram
  companies ||--o{ jobs : posts
  companies |o--o{ users : "employs (employers only)"
  users ||--o| candidate_profiles : "has (1:1)"
  users ||--o{ applications : submits
  jobs ||--o{ applications : receives
  applications ||--o{ application_experiences : lists
  jobs ||--o{ job_tags : ""
  tags ||--o{ job_tags : ""
  users ||--o{ saved_jobs : ""
  jobs ||--o{ saved_jobs : ""
```
*The running example: the job board's tables. `job_tags` and `saved_jobs` are join tables for the two many-to-many relationships.*[^1]

## How it works

### 1. Tables, rows, columns
A **relation** is the maths word for a table. Each table is a named collection of rows, every row has the same named, typed columns, and **rows have no order** unless you ask for one with `ORDER BY`.[^2]

```sql
SELECT title, status FROM jobs ORDER BY posted_at DESC;  -- without ORDER BY, row order is unspecified
```

### 2. Four families of statements

| Family | Statements | What for | Notes |
|---|---|---|---|
| **DDL** (data definition) | `CREATE`, `ALTER`, `DROP` | the shape: tables, constraints, indexes | [[SQL Tables and Keys]], [[SQL Constraints]], [[SQL Migrations]] |
| **DML** (data manipulation) | `INSERT`, `UPDATE`, `DELETE`, `MERGE` | changing rows | throughout |
| **Queries** | `SELECT` with joins, `GROUP BY`, `WITH` | reading and combining | [[SQL Joins]], [[SQL Aggregation]], [[SQL Subqueries and CTEs]] |
| **Transaction control** | `START TRANSACTION`/`BEGIN`, `COMMIT`, `ROLLBACK` | all-or-nothing groups | [[SQL Transactions and Isolation]] |

### 3. Standard SQL vs the dialect
The standard is **ISO/IEC 9075**, last revised in 2023 (SQL:2023). PostgreSQL aims to conform "where such conformance does not contradict traditional features or common sense", so some syntax differs.[^3]

| Standard SQL | PostgreSQL extension or habit |
|---|---|
| `START TRANSACTION` | `BEGIN` (same effect)[^4] |
| `FETCH FIRST 20 ROWS ONLY` | `LIMIT 20` (also MySQL)[^5] |
| `MERGE` | `INSERT … ON CONFLICT`, `RETURNING`[^6] |
| `GENERATED … AS IDENTITY` | `serial` ("not true types")[^7] |
| `varchar(n)` | `text` (not in the standard)[^7] |
| *(no indexes at all)* | `CREATE INDEX` is entirely an extension[^8] |

The worked examples use PostgreSQL 19.0. The original lessons also flag standard forms explicitly. When you switch databases, check the PostgreSQL-only bits first.

### 4. The same thing in TypeScript
The job board's `packages/db` uses Drizzle ORM ([[src 2026-11-29 sql docs|source]]). The original lessons generally end with a short **Drizzle mirror**, so you can see that the ORM is a typed way to write the same SQL.

```ts
// packages/db/src/queries.ts: the SELECT above, in Drizzle
await db.select({ title: jobs.title, status: jobs.status }).from(jobs).orderBy(desc(jobs.postedAt))
```

## Use it when / skip it when

| Use SQL when | Look elsewhere when |
|---|---|
| data has relationships (jobs ↔ companies ↔ applications) | you only store blobs by key (see [[_Caching\|Caching]]) |
| rules must hold no matter which code writes | the data has no stable shape and no rules |
| you need ad-hoc questions ("salary per seniority") | you need full-text ranking at scale (a search engine) |

> [!ai] Added context, not from a source
> The "use it when" table is general guidance, not from the PostgreSQL or Drizzle docs.

## Gotchas

> [!warning] Identical rows are allowed
> SQL doesn't give rows identities, so a table can hold two identical rows.[^9] You prevent that with a **primary key** (next note).

## Grain before syntax

#level/senior A recruiter wants one row per company. Write that promise down before choosing columns. A company with two jobs produces two joined rows, even when both project to the same company name. Projection chooses columns. DISTINCT removes equal output tuples and can silently combine different companies that share a name.[^lab19]

**PostgreSQL 19.0 example** · Compare application rows with distinct employers. Save the example as `sql-overview.sql` and run it in a fresh scratch session.

```sql
-- Compare application rows with distinct employers.
SELECT count(*), count(DISTINCT company_id)
FROM (VALUES (7,1),(7,2),(8,3)) jobs(company_id,id);
```

**Read the result** · 3 jobs, 2 employers. Group by the stable company key when calculating a measure for each employer.[^lab19]

> [!ai] Verified on 2026-12-15
> Ran the SQL above on PostgreSQL 19.0 (Debian 19.0-1.pgdg12+1). The fixture is independent of the full Job Board seed.

See [[SQL Tables and Keys]].

## Check yourself

> [!question]- Why does `SELECT * FROM jobs` sometimes return rows in a different order?
> SQL guarantees no row order. Only `ORDER BY` does.

> [!question]- Is `LIMIT 10` standard SQL?
> No. It's PostgreSQL and MySQL syntax. The standard form is `FETCH FIRST 10 ROWS ONLY`.

> [!ai] Verified (2026-11-29, PostgreSQL 19.0)
> The schema behind the diagram was created and seeded on a real PostgreSQL 19.0 server. `FETCH FIRST 2 ROWS ONLY` and `LIMIT` both ran and returned the same rows. The Drizzle line type-checks with drizzle-orm 1.0.0-rc.6 and TypeScript 7.0.2.

## Related

[[SQL Tables and Keys]] · [[_Job Board|Job Board]] (the domain model) · [[_PostgreSQL|PostgreSQL]] (the dialect in depth) · [[src 2026-11-29 sql docs|Drizzle ORM sources]]

[^1]: [[src 2026-11-29 sql docs]]: postgres `ddl` (Foreign Keys: many-to-many); the table names follow [[_Job Board|Job Board]]
[^2]: [[src 2026-11-29 sql docs]]: postgres `query` (Concepts), `ddl` (Table Basics)
[^3]: [[src 2026-11-29 sql docs]]: postgres `features` (SQL Conformance)
[^4]: [[src 2026-11-29 sql docs]]: postgres `BEGIN` (Compatibility)
[^5]: [[src 2026-11-29 sql docs]]: postgres `SELECT` (Compatibility: LIMIT and OFFSET)
[^6]: [[src 2026-11-29 sql docs]]: postgres `INSERT` (Compatibility)
[^7]: [[src 2026-11-29 sql docs]]: postgres `datatype` (Serial Types, Character Types)
[^8]: [[src 2026-11-29 sql docs]]: postgres `CREATE INDEX` (Compatibility)
[^9]: [[src 2026-11-29 sql docs]]: postgres `ddl` (Table Basics)

[^lab19]: [[src 2026-12-15 sql language and queries]] · PostgreSQL 19.0, checked 2026-12-15.

> [!lesson-nav] SQL · 1 of 20
> [[_SQL|← Previous]] · [[_SQL|Topic map]] · [[SQL Tables and Keys|Next → Tables and Keys]]
