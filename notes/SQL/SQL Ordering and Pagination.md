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

# SQL Ordering and Pagination

> [!abstract] Job Board
> An employer posts between page requests.[^lab19]

## Continue from the last tuple

OFFSET skips positions in a new result and can repeat a row. Use a total order with a unique final key and carry all sort values in a cursor. For descending non-null keys, a lexicographic less-than comparison advances past the last displayed tuple.[^lab19]

### Worked query #level/mid

**PostgreSQL 19.0 example** · Page one ended at score 9 and job 4. Save the example as `sql-ordering-and-pagination.sql` and run it in a fresh scratch session.

```sql
-- Page one ended at score 9 and job 4.
SELECT score,id FROM (VALUES (9,5),(9,4),(9,3),(8,6)) j(score,id)
WHERE (score,id)<(9,4) ORDER BY score DESC,id DESC FETCH FIRST 2 ROWS ONLY;
```

### Boundary cases #level/senior

**Read the result** · The next jobs are 3 and 6. Mixed directions require explicit alternatives such as lower score OR equal score and higher id. Nullable keys require a separate null bucket. A cursor does not freeze mutable rankings. WITH TIES may exceed the page size when boundary peers exist.[^lab19]

> [!ai] Verified on 2026-12-15
> Ran the SQL above on PostgreSQL 19.0 (Debian 19.0-1.pgdg12+1). The fixture is independent of the full Job Board seed.

## Check yourself

> [!question]- Why order by id after score?
> It gives tied jobs unique positions so a page boundary is unambiguous.

> [!question]- Can a cursor guarantee an exactly-once export while scores change?
> Rows can move across the cursor. Use a stable snapshot or materialized export membership for that contract.

## Related

[[SQL Indexes]]

[^lab19]: [[src 2026-12-15 sql language and queries]] · PostgreSQL 19.0, checked 2026-12-15.

> [!lesson-nav] SQL · 12 of 20
> [[SQL Window Functions|← Previous]] · [[_SQL|Topic map]] · [[SQL Views and Materialized Views|Next → Views and Materialized Views]]
