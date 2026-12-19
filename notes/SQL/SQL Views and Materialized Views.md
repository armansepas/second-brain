---
type: concept
status: draft
sources: ["[[src 2026-12-15 sql language and queries]]"]
created: 2026-12-15
updated: 2026-12-15
verified:
review_after: 2027-06-15
generated_by: "gpt-6.3-astra · medium · Codex (T3 Code)"
levels: [junior, mid, senior]
aliases: []
tags: [sql, enriched, concept]
---

# SQL Views and Materialized Views

> [!abstract] Job Board
> Recruiters need live open jobs.[^lab19]

## Freshness as an interface

Analysts tolerate delayed totals. A view stores a query evaluated when read. Simple single-table views can accept writes. WITH CHECK OPTION prevents writes through the view that make rows invisible. LOCAL checks its own predicate and CASCADED includes underlying checks through eligible views.[^lab19]

### Worked query #level/mid

**PostgreSQL 19.0 example** · Compare a live filter with a stored dashboard result. Save the example as `sql-views-and-materialized-views.sql` and run it in a fresh scratch session.

```sql
-- Compare a live filter with a stored dashboard result.
BEGIN;
CREATE TABLE jobs(id int,state text);
CREATE VIEW live AS SELECT * FROM jobs WHERE state='open' WITH CHECK OPTION;
INSERT INTO live VALUES (1,'open');
CREATE MATERIALIZED VIEW totals AS SELECT count(*) AS n FROM live;
INSERT INTO live VALUES (2,'open');
SELECT (SELECT count(*) FROM live),n FROM totals;
REFRESH MATERIALIZED VIEW totals;
ROLLBACK;
```

### Boundary cases #level/senior

**Read the result** · The live count is 2 while the stored count is 1 until refresh. Concurrent refresh keeps readers moving but requires a populated view and a qualifying unique index over plain columns covering every row. Only one refresh per materialized view runs at a time.[^lab19]

> [!ai] Verified on 2026-12-15
> Ran the SQL above on PostgreSQL 19.0 (Debian 19.0-1.pgdg12+1). The fixture is independent of the full Job Board seed.

## Check yourself

> [!question]- What is stored by a materialized view?
> The query result persists across reads until refreshed.

> [!question]- Will a partial unique index support concurrent refresh?
> No. The qualifying unique index must cover every row and use plain columns.

## Related

[[SQL Aggregation]]

[^lab19]: [[src 2026-12-15 sql language and queries]] · PostgreSQL 19.0, checked 2026-12-15.

> [!lesson-nav] SQL · 13 of 20
> [[SQL Ordering and Pagination|← Previous]] · [[_SQL|Topic map]] · [[SQL Subqueries and CTEs|Next → Subqueries and CTEs]]
