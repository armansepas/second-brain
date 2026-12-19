---
type: concept
status: draft
sources: ["[[src 2026-12-15 sql language and queries]]"]
created: 2026-12-15
updated: 2026-12-15
verified:
review_after: 2027-01-15
generated_by: "gpt-6.3-astra · medium · Codex (T3 Code)"
levels: [junior, mid, senior]
aliases: []
tags: [sql, enriched, concept]
---

# SQL What Is New

> [!abstract] SQL on PostgreSQL 19.0 · checked 2026-12-15
> The November 29 source already targeted 19.0. These are features of the November 19 release newly taught here. This checkpoint tracks PostgreSQL support separately from SQL standard editions.[^1]

## Missing observations

#level/mid A job has scores 9, missing, 7. Ordinary LAG respects the missing observation. PostgreSQL 19 adds IGNORE NULLS and explicit RESPECT NULLS for LAG, LEAD, FIRST_VALUE, LAST_VALUE and NTH_VALUE. Use the default when the previous event matters and skip gaps when the previous measurement matters. See [[SQL Window Functions#Partition order and frame]].[^1]

```sql
-- The second job lacks a measurement.
SELECT id, lag(v) OVER w AS previous, lag(v) IGNORE NULLS OVER w AS known
FROM (VALUES (1,9),(2,NULL),(3,7)) j(id,v) WINDOW w AS (ORDER BY id)
ORDER BY id;
CREATE TEMP TABLE imports(id int PRIMARY KEY);
INSERT INTO imports VALUES(1) ON CONFLICT(id) DO SELECT RETURNING id;
INSERT INTO imports VALUES(1) ON CONFLICT(id) DO SELECT RETURNING id;
```

> [!ai] Verified on PostgreSQL 19.0
> Job 3 returned NULL and 9. Both inserts returned 1 in a fresh session.

## Return a conflicting row

#level/senior DO NOTHING RETURNING yields no row for a skipped insert. PostgreSQL 19 adds DO SELECT to return the existing row without manufacturing an update. It can request a row lock. Keep DO UPDATE for a genuine change. Check the minimum server version before deploying either new syntax to a mixed fleet. See [[SQL Merge and Upserts#Choose the conflict contract]].[^1]

## Empty JSON results

An empty list of applicants can change an API response during an upgrade. PostgreSQL 19 changed the query form of JSON_ARRAY from NULL to an empty array on zero rows. The aggregate json_agg still returns SQL NULL for no input. Define the response contract explicitly and test empty as well as populated jobs. See [[SQL Aggregation#How it works]].[^1]

```sql
-- Compare the constructor and aggregate over empty input.
SELECT JSON_ARRAY(SELECT id FROM (VALUES (1)) AS j(id) WHERE false),
       json_agg(id)
FROM (VALUES (1)) AS j(id) WHERE false;
```

> [!ai] Verified on PostgreSQL 19.0
> The first column contained `[]`. The second was SQL NULL.

## History

- 2026-11-29 · [[src 2026-11-29 sql docs]] used 19.0. PostgreSQL 18 introduced temporal keys. The 19 release added a dedicated documentation section.[^1]
- 2026-12-15 · 19.0 → 19.0. Window frames, sets, pagination and views joined the curriculum this pass. Their addition to the vault says nothing about when engines first supported them.

## Next check

Compare [stable release notes](https://www.postgresql.org/docs/current/release.html) with [19.0](https://www.postgresql.org/docs/19/release-19.html). Re-run both examples, inspect migration warnings and update the relevant [[_SQL Interview|questions]].

[^1]: [[src 2026-12-15 sql language and queries]]

> [!lesson-nav] SQL · 20 of 20
> [[SQL Migrations|← Previous]] · [[_SQL|Topic map]] · [[_SQL Interview|Next → SQL Interview]]
