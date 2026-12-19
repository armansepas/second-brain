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

# SQL Data Modification

> [!abstract] Job Board
> Two recruiters try to close the same job.[^lab19]

## Change only the intended state

Put the expected starting state in the UPDATE predicate and read RETURNING. INSERT can take multiple VALUES rows or a query. UPDATE assigns expressions from the old row. DELETE removes the matched rows. Without a WHERE clause both UPDATE and DELETE target every row.[^lab19]

### Worked query #level/mid

**PostgreSQL 19.0 example** · One statement both checks the state and reports the transition. Save the example as `sql-data-modification.sql` and run it in a fresh scratch session.

```sql
-- One statement both checks the state and reports the transition.
CREATE TEMP TABLE jobs(id int PRIMARY KEY,state text);
INSERT INTO jobs VALUES (1,'open'),(2,'closed');
UPDATE jobs SET state='closed' WHERE id=1 AND state='open' RETURNING id;
DELETE FROM jobs WHERE state='draft' RETURNING id;
```

### Boundary cases #level/senior

**Read the result** · The update returns 1 and the delete returns no rows. A repeated close affects zero. With UPDATE FROM, ensure at most one source row per target. A scalar subquery errors on multiple rows and returns NULL on no rows, whereas an unmatched FROM join skips the update.[^lab19]

> [!ai] Verified on 2026-12-15
> Ran the SQL above on PostgreSQL 19.0 (Debian 19.0-1.pgdg12+1). The fixture is independent of the full Job Board seed.

## Check yourself

> [!question]- How can the caller see which jobs changed?
> RETURNING emits affected rows from the statement, avoiding a later read of potentially changed data.

> [!question]- How can replacing a join with a scalar assignment erase values?
> No matching scalar row produces NULL. An unmatched inner FROM join would leave the target untouched.

## Related

[[SQL Transactions and Isolation]]

[^lab19]: [[src 2026-12-15 sql language and queries]] · PostgreSQL 19.0, checked 2026-12-15.

> [!lesson-nav] SQL · 17 of 20
> [[SQL Transactions and Isolation|← Previous]] · [[_SQL|Topic map]] · [[SQL Merge and Upserts|Next → Merge and Upserts]]
