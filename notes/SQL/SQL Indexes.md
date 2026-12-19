---
type: concept
status: draft
sources: ["[[src 2026-12-15 sql language and queries]]", "[[src 2026-11-29 sql docs]]"]
created: 2026-11-29
updated: 2026-12-15
verified:
review_after: 2027-05-29
generated_by: "claude-opus-5-5 · high · Claude Code (T3 Code)"
levels: [junior, mid, senior]
aliases: [CREATE INDEX, B-tree, composite index, partial index, expression index, EXPLAIN]
tags: [enriched, sql, performance, postgresql, drizzle]
---

# SQL Indexes

> [!abstract] In one breath
> An index is a sorted lookup structure the database keeps next to a table, so a query can jump to matching rows instead of scanning them all.
> It speeds up reads, slows down every write a little, and is **not part of the SQL standard**: every database has its own `CREATE INDEX`.

## The story

The job board's home page shows "the 20 newest open jobs". With 300,000 jobs, PostgreSQL reads the whole table, sorts it and keeps 20, on every page view.
An index on the right columns turns that into "walk the first 20 entries of a sorted list".
The craft is picking those columns, because each extra index costs disk space and write time.

## The picture

```mermaid
flowchart LR
  Q["WHERE status = 'open'<br/>ORDER BY posted_at DESC<br/>LIMIT 20"] --> P{"usable index?"}
  P -->|no| SEQ["Seq Scan all rows<br/>→ Sort → Limit"]
  P -->|"(status, posted_at DESC)"| IDX["Index Scan<br/>first 20 entries → Limit"]
```
*The planner chooses. An index only helps when the query's `WHERE`/`ORDER BY` match the index's columns.*[^1]

## How it works

### 1. Create one (PostgreSQL)
"`CREATE INDEX` is a PostgreSQL language extension. There are no provisions for indexes in the SQL standard."[^2]
```sql
CREATE INDEX jobs_company_id_idx ON jobs (company_id);   -- name it so you know later why it exists
DROP INDEX jobs_company_id_idx;
```
Once it exists, PostgreSQL keeps it in sync and uses it when it thinks that's faster. Run `ANALYZE` so its statistics stay current.[^1]
The default index type is **B-tree**. It handles `<`, `<=`, `=`, `>=`, `>`, `BETWEEN`, `IN`, prefix `LIKE 'foo%'` and sorted output.[^10]

### 2. Indexes you already have
`PRIMARY KEY` and `UNIQUE` create a unique B-tree index automatically.[^3] Foreign keys **don't** index the referencing column, so index `jobs.company_id`, `applications.user_id` and `job_tags.tag_id` yourself.[^4]

### 3. Read the plan with EXPLAIN
`EXPLAIN` shows the plan, and `EXPLAIN ANALYZE` runs the query and shows what really happened. On 300,000 jobs (real plans):

**Before**
```text
Limit
  ->  Gather Merge
        ->  Sort  (Sort Key: posted_at DESC)
              ->  Parallel Seq Scan on jobs
                    Filter: (status = 'open'::text)
```
**After** `CREATE INDEX jobs_status_posted_at_idx ON jobs (status, posted_at DESC);`
```text
Limit
  ->  Index Scan using jobs_status_posted_at_idx on jobs
        Index Cond: (status = 'open'::text)
```

### 4. Multicolumn indexes: leftmost first
A multicolumn B-tree index works best when the query constrains the **leading** columns: equality on the first ones, then a range or sort on the next.[^5]

| Query on index `(status, posted_at)` | Uses the index well? |
|---|---|
| `WHERE status = 'open' ORDER BY posted_at` | ✅ equality on the first column, order on the second |
| `WHERE status = 'open'` | ✅ |
| `WHERE posted_at > now() - interval '1 day'` | only via **skip scan**, when `status` has few distinct values |

Since version 18, PostgreSQL's B-tree can **skip scan**: it repeats the search for each value of a leading column that has no condition.[^5] Here `status` has 3 values, so the planner used the index with `Index Cond: (posted_at > …)` (real plan). With many distinct leading values it falls back to a sequential scan.

> [!ai] Added context, not from a source
> "Since version 18" comes from general knowledge of the PostgreSQL 18 release. The PostgreSQL 19 docs describe skip scan without saying when it arrived.

### 5. Partial indexes: index only the rows you query
A partial index covers only rows matching a `WHERE`.[^6] The home page only ever asks for open jobs:
```sql
CREATE INDEX jobs_open_posted_at_idx ON jobs (posted_at DESC) WHERE status = 'open';
```
Real sizes on 300,000 jobs: **672 kB** partial vs **6600 kB** for the same index on all rows. A query for `status = 'closed'` can't use it and does a sequential scan (real plan).

### 6. Expression indexes and unique indexes
An index can be on an expression, and a unique index enforces uniqueness on it. This fixes the case-sensitive email from [[SQL Constraints]]:
```sql
CREATE UNIQUE INDEX users_email_lower_key ON users (lower(email));
-- INSERT 'SARA@example.com' → ERROR: duplicate key … Key (lower(email))=(sara@example.com) already exists.
```
Queries must use the same expression (`WHERE lower(email) = $1`) to benefit.[^7]
A partial **unique** index can enforce a rule a plain constraint can't: "at most one offer per job" (see [[SQL Transactions and Isolation]]).
```sql
CREATE UNIQUE INDEX applications_one_offer_per_job ON applications (job_id) WHERE status = 'offer';
```

### 7. When the index is ignored
| Situation | Why (real plans) |
|---|---|
| `WHERE remote` (half of all rows) | `Seq Scan`: reading half the table through an index is slower than reading it straight |
| `WHERE date(posted_at AT TIME ZONE 'UTC') = '2024-03-01'` | `Parallel Seq Scan`: a function wrapped around the column hides it from a plain index |
| tiny tables | `Seq Scan on users`: six rows fit in one page |

Indexes cost write time, and unused ones should be removed.[^1]

## Drizzle mirror

```ts
// packages/db/src/schema.ts (third argument of pgTable("jobs", …))
(t) => [
  index("jobs_company_id_idx").on(t.companyId),
  index("jobs_open_posted_at_idx").on(t.postedAt.desc()).where(sql`${t.status} = 'open'`),  // partial
]
// applications:
uniqueIndex("applications_one_offer_per_job").on(t.jobId).where(sql`${t.status} = 'offer'`)
```
drizzle-kit generated `CREATE INDEX "jobs_open_posted_at_idx" ON "jobs" ("posted_at" DESC NULLS LAST) WHERE "status" = 'open';` (real output).[^8]

> [!conflict] Drizzle docs vs drizzle-orm 1.0.0-rc.6
> The Drizzle docs show `index('name').on(...).concurrently()`.[^8] In drizzle-orm **1.0.0-rc.6**, `.concurrently` doesn't exist: running it throws `index(...).on(...).concurrently is not a function` (real run). For `CREATE INDEX CONCURRENTLY`, see [[SQL Migrations]].

## Gotchas

> [!warning] Building an index locks out writes
> A plain `CREATE INDEX` blocks inserts, updates and deletes on the table until it finishes. On a live table use `CREATE INDEX CONCURRENTLY` (see [[SQL Migrations]]).[^9]

## Prove an access path pays for itself

#level/senior An index earns its maintenance cost only when a workload benefits. Equality on company followed by descending id supports the first page. A covering column can supply a title without becoming a search key. PostgreSQL still checks visibility and may visit heap pages. Compare plans and write volume before keeping a wider index.[^lab19]

**PostgreSQL 19.0 example** · A tiny relation may favor a sequential scan. Save the example as `sql-indexes.sql` and run it in a fresh scratch session.

```sql
-- A tiny relation may favor a sequential scan.
CREATE TEMP TABLE jobs(id int,company_id int,title text);
CREATE INDEX feed ON jobs(company_id,id DESC) INCLUDE(title);
EXPLAIN SELECT id,title FROM jobs WHERE company_id=7 ORDER BY id DESC LIMIT 10;
```

**Read the result** · The plan is evidence for this table size only. PostgreSQL may also use a multicolumn B-tree via skip scan when a leading key has few distinct values. Verify the production distribution before relying on it.[^lab19]

> [!ai] Verified on 2026-12-15
> Ran the SQL above on PostgreSQL 19.0 (Debian 19.0-1.pgdg12+1). The fixture is independent of the full Job Board seed.

See [[SQL Ordering and Pagination]].

## Check yourself

> [!question]- You have an index on `(company_id, status)`. Does `WHERE status = 'open'` use it well?
> Not well. `status` isn't the leading column, so at best the planner tries a skip scan over every `company_id` value.

> [!question]- Why does the planner ignore an index on `remote`?
> About half the rows match. Reading them through the index costs more than one sequential pass.

> [!question]- What does a partial index buy you?
> A smaller index (here 10× smaller) that's cheaper to maintain, for queries that always include its `WHERE`.

> [!ai] Verified (2026-11-29, PostgreSQL 19.0, drizzle-orm/drizzle-kit 1.0.0-rc.6)
> All plans are real `EXPLAIN (COSTS OFF)` output on the seeded database plus 300,000 generated jobs (inserted in a transaction and rolled back). Index sizes come from `pg_relation_size`. The Drizzle `index`/`uniqueIndex(...).where(...)` lines type-check, and drizzle-kit generated the SQL quoted. The `.concurrently()` failure was reproduced.

## Related

[[SQL Constraints]] · [[SQL Joins]] · [[SQL Migrations]] · [[_PostgreSQL|PostgreSQL]] (GIN, GiST and BRIN indexes) · [[src 2026-11-29 sql docs|Drizzle ORM sources]]

[^1]: [[src 2026-11-29 sql docs]]: postgres `indices` (Introduction)
[^2]: [[src 2026-11-29 sql docs]]: postgres `CREATE INDEX` (Compatibility)
[^3]: [[src 2026-11-29 sql docs]]: postgres `ddl` (Unique Constraints, Primary Keys)
[^4]: [[src 2026-11-29 sql docs]]: postgres `ddl` (Foreign Keys)
[^5]: [[src 2026-11-29 sql docs]]: postgres `indices` (Multicolumn Indexes, skip scan)
[^6]: [[src 2026-11-29 sql docs]]: postgres `indices` (Partial Indexes)
[^7]: [[src 2026-11-29 sql docs]]: postgres `indices` (Indexes on Expressions)
[^8]: [[src 2026-11-29 sql docs]]: drizzle `pg/indexes-constraints` (Indexes)
[^9]: [[src 2026-11-29 sql docs]]: postgres `CREATE INDEX` (Building Indexes Concurrently)
[^10]: [[src 2026-11-29 sql docs]]: postgres `indices` (Index Types: B-Tree)

[^lab19]: [[src 2026-12-15 sql language and queries]] · PostgreSQL 19.0, checked 2026-12-15.

> [!lesson-nav] SQL · 15 of 20
> [[SQL Subqueries and CTEs|← Previous]] · [[_SQL|Topic map]] · [[SQL Transactions and Isolation|Next → Transactions and Isolation]]
