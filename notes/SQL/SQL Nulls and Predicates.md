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

# SQL Nulls and Predicates

> [!abstract] Job Board
> An unknown salary disappears from both the high and low buckets.[^lab19]

## Who passes the filter

Comparisons with SQL NULL generally yield unknown. WHERE and HAVING retain only true. CHECK also admits unknown. IS NULL tests missingness and IS NOT DISTINCT FROM treats two nulls as equal.[^lab19]

### Worked query #level/mid

**PostgreSQL 19.0 example** · Read the three outcomes side by side. Save the example as `sql-nulls-and-predicates.sql` and run it in a fresh scratch session.

```sql
-- Read the three outcomes side by side.
SELECT x, x>50 AS high, (x>50) IS NOT TRUE AS other,
 x IS NOT DISTINCT FROM NULL AS missing
FROM (VALUES (40),(60),(NULL)) j(x) ORDER BY x NULLS LAST;
```

### Boundary cases #level/senior

**Read the result** · The final row has unknown high, true other and true missing. FALSE AND unknown is false. TRUE OR unknown is true. NOT unknown remains unknown. Use NOT EXISTS for absence and decide separately whether null keys should match.[^lab19]

> [!ai] Verified on 2026-12-15
> Ran the SQL above on PostgreSQL 19.0 (Debian 19.0-1.pgdg12+1). The fixture is independent of the full Job Board seed.

## Check yourself

> [!question]- What does NULL = NULL return?
> Unknown. Use IS NULL for missingness.

> [!question]- Can two missing keys match in an anti-join test?
> Ordinary equality never matches them. IS NOT DISTINCT FROM inside NOT EXISTS makes them match if the domain requires it.

## Related

[[SQL Subqueries and CTEs]]

[^lab19]: [[src 2026-12-15 sql language and queries]] · PostgreSQL 19.0, checked 2026-12-15.

> [!lesson-nav] SQL · 5 of 20
> [[SQL Constraints|← Previous]] · [[_SQL|Topic map]] · [[SQL Types and Expressions|Next → Types and Expressions]]
