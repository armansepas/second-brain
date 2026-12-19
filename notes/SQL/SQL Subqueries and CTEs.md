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
aliases: [subquery, EXISTS, NOT IN, CTE, WITH, common table expression, WITH RECURSIVE, derived table]
tags: [enriched, sql, queries, drizzle]
---

# SQL Subqueries and CTEs

> [!abstract] In one breath
> A **subquery** is a query inside another query: a single value, a list for `IN`, a yes/no for `EXISTS`, or a table in `FROM`.
> A **CTE** (`WITH name AS (…)`) gives a subquery a name, so a big query reads top to bottom as small steps.

## The story

The admin dashboard asks harder questions: "jobs paying above the average", "companies with an open remote job", "applications per company, counting companies with none".
Each one is two questions in a row: first compute the average (or the per-company counts), then use it.
Subqueries nest the first question inside the second. CTEs line them up in order instead.

## The picture

```mermaid
flowchart TD
  Q["Outer query"] --> S1["scalar subquery<br/>(SELECT avg(...))<br/>→ one value"]
  Q --> S2["IN (SELECT id ...)<br/>→ a list"]
  Q --> S3["EXISTS (SELECT 1 ...)<br/>→ true / false"]
  Q --> S4["FROM (SELECT ...) AS t<br/>→ a table"]
  C["WITH step1 AS (...),<br/>step2 AS (... FROM step1)"] -->|"named steps"| Q
```
*Where a subquery can go decides what shape it must return.*[^1]

## How it works

### 1. Scalar subquery: one value
Returns exactly one row and one column, usable anywhere a value is.
```sql
SELECT title, salary_max
FROM jobs
WHERE status = 'open'
  AND salary_max > (SELECT avg(salary_max) FROM jobs WHERE status = 'open');   -- avg = 95000
-- Engineering Lead | 130000
```
If it returns two rows: `ERROR: more than one row returned by a subquery used as an expression` (real output).

### 2. EXISTS: is there at least one?
`EXISTS` is true if the subquery returns any row, and it stops at the first one. A **correlated** subquery refers to the outer row (`c.id` below).[^2]
```sql
SELECT c.name
FROM companies c
WHERE EXISTS (
  SELECT 1 FROM jobs j                       -- the select list doesn't matter, so SELECT 1
  WHERE j.company_id = c.id AND j.status = 'open' AND j.remote
);
-- Acme Analytics, Blue Fern
```
Unlike a join, `EXISTS` returns each outer row at most once, however many matches it has.[^2]

### 3. IN, and the NOT IN trap
`IN (subquery)` is true if any value is equal. The subquery must return one column.[^2]
```sql
SELECT name FROM users
WHERE id IN (SELECT a.user_id FROM applications a JOIN jobs j ON j.id = a.job_id WHERE j.company_id = 1);
-- Lena, Omid, Sara
```

> [!warning] NOT IN + one NULL = no rows
> "Which companies have no employer account?" The obvious query returns **0** rows (real output):
> ```sql
> SELECT name FROM companies WHERE id NOT IN (SELECT company_id FROM users);   -- users.company_id has NULLs
> ```
> If the list holds a NULL and there's no match, `NOT IN` is NULL, not true.[^2] Use `NOT EXISTS`, which returns Quiet Labs:
> ```sql
> SELECT name FROM companies c WHERE NOT EXISTS (SELECT 1 FROM users u WHERE u.company_id = c.id);
> ```

### 4. Subquery in FROM (a derived table)
```sql
SELECT seniority, avg_max
FROM (
  SELECT seniority, avg(salary_max) AS avg_max
  FROM jobs WHERE status = 'open' GROUP BY seniority
) AS per_level                           -- the standard requires this alias; PostgreSQL doesn't
WHERE avg_max > 70000;
```
[^3]

### 5. WITH: named steps (CTEs)
A CTE works like a temporary table "that exist[s] just for one query".[^4]

**Pattern** (standard)
```sql
WITH step_one AS (SELECT ...),
     step_two AS (SELECT ... FROM step_one)
SELECT ... FROM step_two;
```

**In the job board:** applications per company for open jobs, keeping companies with none
```sql
WITH open_jobs AS (
  SELECT id, company_id FROM jobs WHERE status = 'open'
), apps_per_company AS (
  SELECT oj.company_id, count(a.id) AS applications
  FROM open_jobs oj
  LEFT JOIN applications a ON a.job_id = oj.id
  GROUP BY oj.company_id
)
SELECT c.name, coalesce(apc.applications, 0) AS applications   -- Quiet Labs: no group, so NULL → 0
FROM companies c
LEFT JOIN apps_per_company apc ON apc.company_id = c.id
ORDER BY applications DESC;
-- Acme Analytics 3 · Blue Fern 2 · Quiet Labs 0
```

**Fixing fan-out:** aggregate each 1:n table in its own CTE, then join the small results (Sara: 3 applications, 2 saved, real output).
```sql
WITH app_counts   AS (SELECT user_id, count(*) AS n FROM applications GROUP BY user_id),
     saved_counts AS (SELECT user_id, count(*) AS n FROM saved_jobs  GROUP BY user_id)
SELECT u.name, coalesce(ac.n, 0) AS applications, coalesce(sc.n, 0) AS saved
FROM users u
LEFT JOIN app_counts ac   ON ac.user_id = u.id
LEFT JOIN saved_counts sc ON sc.user_id = u.id
WHERE u.role = 'candidate';
```

### 6. WITH RECURSIVE
`RECURSIVE` lets a CTE refer to its own output. That adds something "not otherwise possible in standard SQL", such as walking a tree or generating a series.[^5]
```sql
WITH RECURSIVE weeks(n, week_start) AS (
  SELECT 1, date '2026-11-02'                                   -- start
  UNION ALL
  SELECT n + 1, week_start + 7 FROM weeks WHERE n < 4           -- step, with a stop condition
)
SELECT w.week_start, count(j.id) AS jobs_posted
FROM weeks w
LEFT JOIN jobs j ON j.posted_at >= w.week_start AND j.posted_at < w.week_start + 7
GROUP BY w.week_start ORDER BY w.week_start;
-- 2026-11-02 1 · 2026-11-09 1 · 2026-11-16 1 · 2026-11-23 0
```

### 7. Standard or PostgreSQL?

| Feature | Standard? |
|---|---|
| scalar, `IN`, `EXISTS`, `ANY`/`ALL` subqueries | standard ("SQL-compliant subquery expressions")[^2] |
| `WITH`, `WITH RECURSIVE` | standard |
| omitting the alias of a subquery in `FROM` | **PostgreSQL**[^3] |
| `WITH … AS MATERIALIZED` / `NOT MATERIALIZED` | **PostgreSQL**[^3] |
| `INSERT`/`UPDATE`/`DELETE`/`MERGE` inside `WITH` | **PostgreSQL**[^3] |

> [!tip] CTEs aren't an optimisation fence by default (PostgreSQL)
> A side-effect-free CTE that's referenced **once** is folded into the main query, so indexes still apply. One referenced twice is computed once (*materialized*). `NOT MATERIALIZED` or `MATERIALIZED` overrides that.[^6]

## Drizzle mirror

```ts
// packages/db/src/queries/analytics.ts
const appsPerCompany = db.$with("apps_per_company").as(
  db.select({ companyId: jobs.companyId, applications: count(applications.id).as("applications") })
    .from(jobs)
    .leftJoin(applications, eq(applications.jobId, jobs.id))
    .where(eq(jobs.status, "open"))
    .groupBy(jobs.companyId),
);
const funnel = await db.with(appsPerCompany)                       // WITH apps_per_company AS (...)
  .select({ name: companies.name, applications: sql<number>`coalesce(${appsPerCompany.applications}, 0)::int` })
  .from(companies)
  .leftJoin(appsPerCompany, eq(appsPerCompany.companyId, companies.id));

// EXISTS
db.select({ name: companies.name }).from(companies).where(exists(
  db.select({ one: sql`1` }).from(jobs).where(and(eq(jobs.companyId, companies.id), eq(jobs.status, "open"))),
));
```
Drizzle has `db.$with(...).as(...)` for CTEs and `.as('alias')` for subqueries in `FROM` or joins.[^7]

## Gotchas

> [!warning] Aggregates inside a CTE need an alias in Drizzle
> A computed column read from outside the CTE needs `.as("name")` (as on `count(...)` above), so the outer query can refer to it.

> Without the alias, Drizzle throws: "You tried to reference "n" field from a subquery, which is a raw SQL field, but it doesn't have an alias declared." (real run, drizzle-orm 1.0.0-rc.6)

## Terminate a cyclic traversal

#level/senior A referral chain can point back to its starting person. UNION removes duplicate output rows, so adding a changing depth defeats that safeguard. CYCLE tracks identity along each path, flags the repeated row and stops expanding that path. SEARCH DEPTH FIRST or BREADTH FIRST builds a sort key. Order by it explicitly for presentation.[^lab19]

**PostgreSQL 19.0 example** · Follow a two-person referral loop. Save the example as `sql-subqueries-and-ctes.sql` and run it in a fresh scratch session.

```sql
-- Follow a two-person referral loop.
WITH RECURSIVE walk(id,depth) AS (
 VALUES (1,0) UNION ALL
 SELECT 3-id,depth+1 FROM walk
) CYCLE id SET looped USING path
SELECT id,depth,looped FROM walk ORDER BY depth;
```

**Read the result** · The path is 1, 2, 1. Only the last row is flagged. Filter flagged rows in the outer query if the report should omit them. Separate paths may still reach the same person.[^lab19]

> [!ai] Verified on 2026-12-15
> Ran the SQL above on PostgreSQL 19.0 (Debian 19.0-1.pgdg12+1). The fixture is independent of the full Job Board seed.

See [[SQL Set Operations]].

## Check yourself

> [!question]- Why did `NOT IN (SELECT company_id FROM users)` return nothing?
> `users.company_id` contains NULLs, and NOT IN against a list containing NULL is never true. Use NOT EXISTS.

> [!question]- When does a CTE beat a nested subquery?
> When the query has steps. Each step gets a name and reads top to bottom, and a step can be reused.

> [!question]- What does every recursive CTE need?
> A non-recursive start, `UNION [ALL]`, and a recursive step with a condition that eventually stops it.

> [!ai] Verified (2026-11-29, PostgreSQL 19.0, drizzle-orm 1.0.0-rc.6)
> Every SQL result and error is real psql output, including the NOT IN = 0 rows vs NOT EXISTS = Quiet Labs comparison. The Drizzle `$with` and `exists` queries type-check and returned the same results as raw SQL (`3 / 2 / 0` and `Acme Analytics, Blue Fern`).

## Related

[[SQL Aggregation]] · [[SQL Joins]] · [[SQL Indexes]] · [[src 2026-11-29 sql docs|Drizzle ORM sources]]

[^1]: [[src 2026-11-29 sql docs]]: postgres `queries` (Subqueries, WITH Queries)
[^2]: [[src 2026-11-29 sql docs]]: postgres `func/func-subquery` (EXISTS, IN, NOT IN)
[^3]: [[src 2026-11-29 sql docs]]: postgres `SELECT` (Compatibility: sub-SELECT aliases, data-modifying statements in WITH, nonstandard clauses)
[^4]: [[src 2026-11-29 sql docs]]: postgres `queries` (WITH Queries: SELECT in WITH)
[^5]: [[src 2026-11-29 sql docs]]: postgres `queries` (Recursive Queries)
[^6]: [[src 2026-11-29 sql docs]]: postgres `queries` (Common Table Expression Materialization)
[^7]: [[src 2026-11-29 sql docs]]: drizzle `pg/select` (WITH clause, Select from subquery)

[^lab19]: [[src 2026-12-15 sql language and queries]] · PostgreSQL 19.0, checked 2026-12-15.

> [!lesson-nav] SQL · 14 of 20
> [[SQL Views and Materialized Views|← Previous]] · [[_SQL|Topic map]] · [[SQL Indexes|Next → Indexes]]
