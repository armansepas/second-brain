---
type: concept
status: draft
sources: ["[[src 2026-11-29 sql docs]]"]
created: 2026-11-29
updated: 2026-11-29
verified:
review_after: 2027-05-29
generated_by: "claude-opus-5-5 · high · Claude Code (T3 Code)"
levels: [junior, mid]
aliases: [GROUP BY, HAVING, aggregate functions, COUNT, FILTER, WHERE vs HAVING]
tags: [sql, queries, analytics, drizzle]
---

# SQL Aggregation

> [!abstract] In one breath
> `GROUP BY` folds rows that share values into one row per group, and aggregate functions (`count`, `sum`, `avg`, `max`) summarise each group.
> `WHERE` filters rows **before** grouping, and `HAVING` filters groups **after**.

## The story

The admin dashboard of the job board wants "applications per job", "salary stats per seniority" and "trending tags".
Fetching every row and summing in JavaScript works for six jobs but not for six hundred thousand.
One `GROUP BY` asks the database to do it where the data lives.

## The picture

```mermaid
flowchart LR
  F["FROM + JOIN<br/>build rows"] --> W["WHERE<br/>drop rows"] --> G["GROUP BY<br/>fold into groups,<br/>compute aggregates"] --> H["HAVING<br/>drop groups"] --> S["SELECT<br/>output columns"] --> O["ORDER BY"] --> L["LIMIT / FETCH"]
```
*The logical order a SELECT runs in. It explains why `WHERE` can't use `count(*)` and why `HAVING` can.*[^1]

## How it works

### 1. GROUP BY + an aggregate
**Pattern** (standard)
```sql
SELECT group_col, aggregate(expr)
FROM t
GROUP BY group_col;
```
After grouping, a column that isn't in `GROUP BY` may only appear inside an aggregate, because a group has no single value for it.[^2]

**In the job board:** applications per job
```sql
SELECT j.title, count(a.id) AS applications
FROM jobs j
LEFT JOIN applications a ON a.job_id = j.id     -- LEFT: keep jobs with zero applications
GROUP BY j.id, j.title
ORDER BY applications DESC, j.title;
```
```text
          title           | applications
--------------------------+--------------
 Backend Engineer (Node)  |            2
 Frontend Engineer        |            2
 Data Analyst             |            1
 Senior Frontend Engineer |            1
 Engineering Lead         |            0
 Intern, Platform         |            0
```

### 2. `count(*)` vs `count(col)`
`count(*)` counts rows; `count(col)` counts non-NULL values. After a `LEFT JOIN` that difference is the whole answer:
```text
       title       | count(*) | count(a.id)
-------------------+----------+-------------
 Frontend Engineer |        2 |           2
 Engineering Lead  |        1 |           0    ← the NULL-filled row is still a row
```

> [!ai] Added context, not from a source
> The `count(*)`/`count(col)` rule and "aggregates skip NULLs" come from PostgreSQL's aggregate-function reference, which wasn't fetched for this topic. The outputs above are real, so the behaviour is verified.

### 3. WHERE vs HAVING
`WHERE` picks the input rows before aggregation, so it can't contain aggregates. `HAVING` picks groups after aggregation, so it usually does.[^3]

**In the job board:** salary stats for open jobs, only for seniorities with at least 2 open jobs
```sql
SELECT seniority,
       count(*)               AS jobs,
       round(avg(salary_min)) AS avg_min,
       max(salary_max)        AS top_max
FROM jobs
WHERE status = 'open'          -- row filter: before grouping (cheaper)
GROUP BY seniority
HAVING count(*) >= 2           -- group filter: after grouping
ORDER BY seniority;
-- mid | 2 | 62500 | 80000
```
Putting the aggregate in `WHERE` fails: `ERROR: aggregate functions are not allowed in WHERE` (real output).
A condition with no aggregate belongs in `WHERE`, where it runs before the grouping work.[^3]

### 4. FILTER: a WHERE for one aggregate
`FILTER (WHERE …)` removes rows from **one** aggregate's input only.[^3] It turns a status breakdown into a single query:
```sql
SELECT j.title,
       count(a.id)                                      AS total,
       count(a.id) FILTER (WHERE a.status = 'offer')    AS offers,
       count(a.id) FILTER (WHERE a.status = 'rejected') AS rejected
FROM jobs j JOIN applications a ON a.job_id = j.id
GROUP BY j.id, j.title;
-- Backend Engineer (Node) | 2 | 1 | 1
```

### 5. Group by the primary key
If you group by a table's primary key, PostgreSQL lets you select that table's other columns, because they're *functionally dependent* on the key.[^4]
```sql
SELECT c.name, count(j.id) AS jobs
FROM companies c LEFT JOIN jobs j ON j.company_id = c.id
GROUP BY c.id;                 -- c.name allowed: it depends on c.id
```
Grouping by a non-key column and selecting another fails: `column "j.title" must appear in the GROUP BY clause or be used in an aggregate function` (real output).

### 6. Standard or PostgreSQL?

| Feature | Standard? |
|---|---|
| `GROUP BY`, `HAVING`, `count`/`sum`/`avg`/`min`/`max` | standard |
| `FILTER (WHERE …)` on aggregates | standard (SQL:2003) |
| grouping by an output-column name or position | PostgreSQL extends SQL-92 here[^5] |
| functional dependency on the PK | PostgreSQL recognises **only** the PK case; the standard specifies more[^5] |
| `string_agg(…)` | **PostgreSQL** function |

> [!ai] Added context, not from a source
> "`FILTER` is standard (SQL:2003)" and "`string_agg` is PostgreSQL-only" are from general knowledge. The fetched pages don't state either.

## Drizzle mirror

```ts
// packages/db/src/queries/analytics.ts: trending tags among open jobs
const trending = await db
  .select({ tag: tags.name, openJobs: count() })
  .from(tags)
  .innerJoin(jobTags, eq(jobTags.tagId, tags.id))
  .innerJoin(jobs, and(eq(jobs.id, jobTags.jobId), eq(jobs.status, "open")))
  .groupBy(tags.name)
  .having(({ openJobs }) => gte(openJobs, 2))       // HAVING on the selected alias
  .orderBy(({ openJobs }) => [desc(openJobs), tags.name]);
// real output: typescript 3, node 2, react 2
```
`count()`, `countDistinct()`, `sum()`, `avg()`, `max()` are Drizzle helpers over the SQL functions.[^6]

## Gotchas

> [!warning] Fan-out inflates aggregates
> Joining `users` to `applications` **and** `saved_jobs` gives Sara 6 and 6 instead of 3 and 2 (real output). `count(DISTINCT a.id)` fixes counts. Sums need pre-aggregating in a subquery or CTE first (see [[SQL Subqueries and CTEs]]).

> [!warning] Aggregates over no rows
> `count` of nothing is `0`, but `sum` and `avg` of nothing are `NULL` (real run). Wrap them in `coalesce(sum(x), 0)` when the UI expects a number.

## Check yourself

> [!question]- Why can't `WHERE count(*) > 1` work?
> `WHERE` runs before grouping, when no groups and no counts exist yet. Use `HAVING`.

> [!question]- Jobs with zero applications show up with `count(a.id)` but show 1 with `count(*)`. Why?
> The LEFT JOIN adds one NULL-filled row. `count(*)` counts it, and `count(a.id)` skips the NULL.

> [!question]- When is a filter better in WHERE than in HAVING?
> Whenever it doesn't use an aggregate. Rows are removed before the grouping work.

> [!ai] Verified (2026-11-29, PostgreSQL 19.0, drizzle-orm 1.0.0-rc.6)
> Every result and error above is real psql output from the seeded database. The Drizzle `groupBy`/`having` query ran and returned the same three tags, and `countDistinct` returned 3/2 for Sara, the same as raw SQL `count(DISTINCT …)`.

## Related

[[SQL Joins]] · [[SQL Subqueries and CTEs]] · [[SQL Indexes]] · [[_pandas|pandas]] (the same idea: `groupby`) · [[_Drizzle ORM|Drizzle ORM]]

[^1]: [[src 2026-11-29 sql docs]]: postgres `SELECT` (Description: general processing)
[^2]: [[src 2026-11-29 sql docs]]: postgres `queries` (The GROUP BY and HAVING Clauses)
[^3]: [[src 2026-11-29 sql docs]]: postgres `query` (tutorial: Aggregate Functions, WHERE vs HAVING, FILTER)
[^4]: [[src 2026-11-29 sql docs]]: postgres `queries` (GROUP BY: functional dependency)
[^5]: [[src 2026-11-29 sql docs]]: postgres `SELECT` (Compatibility: namespace for GROUP BY, functional dependencies)
[^6]: [[src 2026-11-29 sql docs]]: drizzle `pg/select` (Aggregations, Aggregations helpers)
