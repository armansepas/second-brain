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

# SQL Set Operations

> [!abstract] Job Board
> Two importers disagree about a job.[^lab19]

## Combine feeds without losing evidence

UNION ALL appends all occurrences. UNION removes duplicates over the entire projected row. INTERSECT retains common rows and EXCEPT keeps left-only rows. Operands must return the same number of columns with compatible types by position.[^lab19]

### Worked query #level/mid

**PostgreSQL 19.0 example** · Two copies arrive on the left and one on the right. Save the example as `sql-set-operations.sql` and run it in a fresh scratch session.

```sql
-- Two copies arrive on the left and one on the right.
WITH a(id) AS (VALUES (1),(1),(2)), b(id) AS (VALUES (1),(3))
SELECT id FROM a EXCEPT ALL SELECT id FROM b ORDER BY id;
```

### Boundary cases #level/senior

**Read the result** · One 1 survives beside 2. With m left and n right copies, EXCEPT ALL keeps max(m−n,0) and INTERSECT ALL keeps min(m,n). INTERSECT binds tighter than UNION and EXCEPT. Parenthesize a branch for local ordering or limits.[^lab19]

> [!ai] Verified on 2026-12-15
> Ran the SQL above on PostgreSQL 19.0 (Debian 19.0-1.pgdg12+1). The fixture is independent of the full Job Board seed.

## Check yourself

> [!question]- Which operator keeps every import event?
> UNION ALL appends occurrences without deduplication.

> [!question]- How is A UNION B INTERSECT C grouped?
> The intersection runs as B INTERSECT C before the union. Parenthesize an intended left-to-right result.

## Related

[[SQL Joins]]

[^lab19]: [[src 2026-12-15 sql language and queries]] · PostgreSQL 19.0, checked 2026-12-15.

> [!lesson-nav] SQL · 9 of 20
> [[SQL Joins|← Previous]] · [[_SQL|Topic map]] · [[SQL Aggregation|Next → Aggregation]]
