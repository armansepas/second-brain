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
aliases: [JOIN, INNER JOIN, LEFT JOIN, OUTER JOIN, anti join, USING, NATURAL JOIN]
tags: [enriched, sql, queries, drizzle]
---

# SQL Joins

> [!abstract] In one breath
> A join combines rows from two tables wherever a condition matches. `INNER` keeps only matches, `LEFT` keeps every left row and fills the missing side with `NULL`, and `FULL` keeps both sides.
> Normalized tables are only useful because joins put them back together.

## The story

The job list page shows "Frontend Engineer · Acme Analytics", but the job row only holds `company_id = 1`.
The admin page lists **every** company with its open jobs, including Quiet Labs, which has none.
The first needs an inner join, the second a left join. Use the wrong one and Quiet Labs silently disappears from the admin page.

## The picture

```mermaid
flowchart TB
  subgraph inner["INNER JOIN"]
    I1["only matching pairs"]
  end
  subgraph left["LEFT JOIN"]
    L1["matching pairs"] --- L2["+ unmatched left rows,<br/>right side NULL"]
  end
  subgraph full["FULL JOIN"]
    F1["matching pairs"] --- F2["+ unmatched left rows"] --- F3["+ unmatched right rows"]
  end
  inner --> left --> full
```
*Every outer join starts as an inner join, then adds back the rows that found no match.*[^1]

## How it works

### 1. INNER JOIN: only the matches
For each row of T1, the result has a row for each row of T2 that satisfies the condition.[^1]

**Pattern** (standard)
```sql
SELECT ... FROM t1 [INNER] JOIN t2 ON t1.col = t2.col
```

**In the job board:** the public job list
```sql
SELECT j.title, c.name AS company
FROM jobs AS j                          -- aliases keep long queries readable
JOIN companies AS c ON c.id = j.company_id
WHERE j.status = 'open'
ORDER BY j.id;
```
```text
          title           |    company
--------------------------+----------------
 Frontend Engineer        | Acme Analytics
 Senior Frontend Engineer | Acme Analytics
 Backend Engineer (Node)  | Blue Fern
 Engineering Lead         | Blue Fern
```

### 2. LEFT JOIN: keep every left row
After the inner join, each T1 row with no match is added once, with `NULL`s for T2's columns.[^1]

**In the job board:** every company, with its open jobs
```sql
SELECT c.name, j.title
FROM companies c
LEFT JOIN jobs j ON j.company_id = c.id AND j.status = 'open'   -- filter the RIGHT side in ON
ORDER BY c.id, j.id;
```
```text
      name      |          title
----------------+--------------------------
 Acme Analytics | Frontend Engineer
 Acme Analytics | Senior Frontend Engineer
 Blue Fern      | Backend Engineer (Node)
 Blue Fern      | Engineering Lead
 Quiet Labs     |                          ← kept, title is NULL
```

> [!warning] A WHERE on the right table cancels the LEFT JOIN
> Move `j.status = 'open'` from `ON` to `WHERE`, and Quiet Labs vanishes: its `NULL` status isn't `'open'`, so `WHERE` drops it (real run: 4 rows instead of 5).
> `ON` decides which rows *match*. `WHERE` filters the *result*. The docs warn that conditions in `ON` "need to be thought out carefully".[^2]

### 3. Anti join: rows with no match
**In the job board:** jobs nobody applied to. `LEFT JOIN`, then keep the rows where the right side is missing.
```sql
SELECT j.title
FROM jobs j
LEFT JOIN applications a ON a.job_id = j.id
WHERE a.id IS NULL;         -- here WHERE on the right side is the point
-- Engineering Lead, Intern, Platform
```
`NOT EXISTS` does the same and often reads better (see [[SQL Subqueries and CTEs]]).

### 4. Many-to-many: two joins through the join table
```sql
SELECT j.title, t.name AS tag
FROM jobs j
JOIN job_tags jt ON jt.job_id = j.id
JOIN tags t      ON t.id = jt.tag_id
WHERE j.id = 4;
-- Backend Engineer (Node) | node / sql / typescript
```
Joins nest left to right unless you add parentheses.[^1]

### 5. RIGHT, FULL, CROSS
| Join | Keeps | When |
|---|---|---|
| `RIGHT JOIN` | every right row | rarely: swap the tables and use `LEFT` |
| `FULL JOIN` | unmatched rows from both sides | reconciling two lists |
| `CROSS JOIN` | every pair (N × M rows) | generating combinations, such as every week × every tag |

[^1]

### 6. ON, USING, NATURAL
| Form | Example | Verdict |
|---|---|---|
| `ON` | `ON a.user_id = u.id` | ✅ always works, explicit |
| `USING (col)` | `JOIN t2 USING (num)` | ok when both columns share a name; outputs the column once |
| `NATURAL JOIN` | joins on **all** same-named columns | ❌ risky: a new column with a shared name silently changes the join[^3] |

> [!ai] Added context, not from a source
> All join types and all three condition forms here are standard SQL (SQL-92). The PostgreSQL compatibility notes list no extensions for them, but they don't say "standard" outright. `LATERAL` is standard too.

## Drizzle mirror

```ts
// packages/db/src/queries/companies.ts
const rows = await db
  .select({ company: companies.name, job: jobs.title })
  .from(companies)
  .leftJoin(jobs, and(eq(jobs.companyId, companies.id), eq(jobs.status, "open")))  // filter inside ON
  .orderBy(companies.id, jobs.id);
const first: string | null = rows[0].job;   // left-joined columns are typed nullable
```
Drizzle supports inner, left, right, full and cross joins (plus `LATERAL` variants), and its syntax aims at "a balance between the SQL-likeness and type safety".[^4]

## Gotchas

> [!warning] Joining two 1:n tables multiplies rows
> Joining `users` to both `applications` (3 for Sara) and `saved_jobs` (2 for Sara) gives Sara 3 × 2 = 6 rows, so `count()` says 6 and 6 (real output). Fixes are in [[SQL Aggregation]] and [[SQL Subqueries and CTEs]].

## Top one per parent with LATERAL

#level/senior A dashboard needs the newest posting beside every employer. LATERAL allows a relation on the right to read the current left row. Put the limit inside that relation so it applies per employer. LEFT JOIN preserves an employer with no result. A cross join would drop it.[^lab19]

**PostgreSQL 19.0 example** · Here larger ids define the preferred job for this exercise. Save the example as `sql-joins.sql` and run it in a fresh scratch session.

```sql
-- Here larger ids define the preferred job for this exercise.
SELECT c.id,j.id FROM (VALUES (7),(8)) c(id)
LEFT JOIN LATERAL (
 SELECT id FROM (VALUES (7,1),(7,2)) jobs(company_id,id)
 WHERE company_id=c.id ORDER BY id DESC LIMIT 1
) j ON true ORDER BY c.id;
```

**Read the result** · Employer 7 gets job 2 and employer 8 gets NULL. For publication time, order by timestamp and a unique id. Compare indexed probes against one ranked scan for a broad report.[^lab19]

> [!ai] Verified on 2026-12-15
> Ran the SQL above on PostgreSQL 19.0 (Debian 19.0-1.pgdg12+1). The fixture is independent of the full Job Board seed.

See [[SQL Ordering and Pagination]].

## Check yourself

> [!question]- You need every candidate, with their profile headline if they have one. Which join?
> `users LEFT JOIN candidate_profiles`. Candidates without a profile stay, with a NULL headline.

> [!question]- Why did Quiet Labs disappear when the status filter moved to WHERE?
> Its unmatched row has NULL in `j.status`. `WHERE j.status = 'open'` is not true for NULL, so the row is dropped.

> [!question]- Why avoid NATURAL JOIN?
> It joins on every column name the tables share, so adding a column like `created_at` to both changes the query silently.

> [!ai] Verified (2026-11-29, PostgreSQL 19.0, drizzle-orm 1.0.0-rc.6)
> Every result table is real psql output from the seeded job board database, including the 5-vs-4-row ON/WHERE comparison and the 6/6 fan-out. The Drizzle `leftJoin` ran against the same data and returned the same five rows, with `job: null` for Quiet Labs. The `string | null` assignment type-checks.

## Related

[[SQL Relationships]] · [[SQL Aggregation]] · [[SQL Subqueries and CTEs]] · [[SQL Indexes]] (indexes on join columns) · [[src 2026-11-29 sql docs|Drizzle ORM sources]]

[^1]: [[src 2026-11-29 sql docs]]: postgres `queries` (Joined Tables: join types)
[^2]: [[src 2026-11-29 sql docs]]: postgres `queries` (Joined Tables: conditions in ON)
[^3]: [[src 2026-11-29 sql docs]]: postgres `queries` (Joined Tables: USING and NATURAL)
[^4]: [[src 2026-11-29 sql docs]]: drizzle `pg/joins`

[^lab19]: [[src 2026-12-15 sql language and queries]] · PostgreSQL 19.0, checked 2026-12-15.

> [!lesson-nav] SQL · 8 of 20
> [[SQL Relationships|← Previous]] · [[_SQL|Topic map]] · [[SQL Set Operations|Next → Set Operations]]
