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

# SQL Types and Expressions

> [!abstract] Job Board
> The dashboard shows zero offers per application because integer division truncates.[^lab19]

## Build a rate with units

Cast before division. NULLIF turns a zero denominator into NULL. COALESCE picks the first non-null fallback. CASE evaluates the first true branch and uses ELSE or NULL if none qualifies. Branches need a common result type.[^lab19]

### Worked query #level/mid

**PostgreSQL 19.0 example** · Keep an undefined rate separate from a real zero. Save the example as `sql-types-and-expressions.sql` and run it in a fresh scratch session.

```sql
-- Keep an undefined rate separate from a real zero.
SELECT n,d, round(n::numeric/NULLIF(d,0),2) AS rate,
 CASE WHEN d=0 THEN 'no sample' ELSE 'measured' END AS label
FROM (VALUES (1,3),(0,2),(0,0)) a(n,d);
```

### Boundary cases #level/senior

**Read the result** · The rates are 0.33, 0.00 and NULL. Casting the integer quotient afterwards loses the fraction. Put the guard in the denominator itself. A constant invalid expression can fail during planning even inside an unused CASE arm.[^lab19]

> [!ai] Verified on 2026-12-15
> Ran the SQL above on PostgreSQL 19.0 (Debian 19.0-1.pgdg12+1). The fixture is independent of the full Job Board seed.

## Check yourself

> [!question]- What does integer 1 divided by 3 yield here?
> Zero. PostgreSQL truncates integral division toward zero.

> [!question]- Can a dead CASE branch always hide a constant divide-by-zero?
> No. Constant folding can evaluate it during planning. Guard the divisor directly with NULLIF.

## Related

[[SQL Aggregation]]

[^lab19]: [[src 2026-12-15 sql language and queries]] · PostgreSQL 19.0, checked 2026-12-15.

> [!lesson-nav] SQL · 6 of 20
> [[SQL Nulls and Predicates|← Previous]] · [[_SQL|Topic map]] · [[SQL Relationships|Next → Relationships]]
