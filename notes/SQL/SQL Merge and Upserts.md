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

# SQL Merge and Upserts

> [!abstract] Job Board
> A partner sends a batch of postings.[^lab19]

## Choose the conflict contract

MERGE joins source to target, classifies each candidate and executes the first applicable WHEN. Put identity in ON and business conditions in WHEN. PostgreSQL also supports NOT MATCHED BY SOURCE for a complete snapshot. Using it to delete absent jobs from a partial feed is dangerous.[^lab19]

### Worked query #level/mid

**PostgreSQL 19.0 example** · Reconcile a complete two-job feed, then upsert one key. Save the example as `sql-merge-and-upserts.sql` and run it in a fresh scratch session.

```sql
-- Reconcile a complete two-job feed, then upsert one key.
CREATE TEMP TABLE jobs(id int PRIMARY KEY,title text);
INSERT INTO jobs VALUES (1,'Old');
MERGE INTO jobs j USING (VALUES (1,'New'),(2,'QA')) s(id,title)
ON j.id=s.id WHEN MATCHED THEN UPDATE SET title=s.title
WHEN NOT MATCHED THEN INSERT VALUES (s.id,s.title);
INSERT INTO jobs VALUES (2,'Test') ON CONFLICT(id)
DO UPDATE SET title=excluded.title RETURNING *;
```

### Boundary cases #level/senior

**Read the result** · Job 2 ends as Test. ON CONFLICT DO UPDATE guarantees an insert-or-update outcome absent independent errors. MERGE can encounter a unique violation after a concurrent insert. Deduplicate incoming keys before either operation. DO NOTHING skips a conflict and returns no changed row.[^lab19]

> [!ai] Verified on 2026-12-15
> Ran the SQL above on PostgreSQL 19.0 (Debian 19.0-1.pgdg12+1). The fixture is independent of the full Job Board seed.

## What does the caller need back?

| Intent | PostgreSQL action | Effect on conflict |
|---|---|---|
| Ignore a duplicate event | DO NOTHING | No affected row to return |
| Find or create a stable id | DO SELECT RETURNING | Returns the existing row on 19 |
| Apply the new title | DO UPDATE SET | Writes the update when its condition passes |
| Reconcile a complete feed | MERGE | First applicable action per candidate |

#level/senior Choose a non-deferrable unique arbiter for DO UPDATE or DO SELECT. An exclusion constraint cannot arbitrate those actions. A DO UPDATE condition that rejects the existing row can still leave it locked and absent from RETURNING. See [[SQL What Is New#Return a conflicting row]].[^lab19]

## Check yourself

> [!question]- What does excluded.title denote?
> The proposed incoming value for the insert. The target table holds the existing value.

> [!question]- Can MERGE replace a hot-key atomic upsert?
> Concurrent insertion can cause a uniqueness error in MERGE. Use ON CONFLICT DO UPDATE with the matching unique arbiter for that contract.

## Related

[[SQL Constraints]]

[^lab19]: [[src 2026-12-15 sql language and queries]] · PostgreSQL 19.0, checked 2026-12-15.

> [!lesson-nav] SQL · 18 of 20
> [[SQL Data Modification|← Previous]] · [[_SQL|Topic map]] · [[SQL Migrations|Next → Migrations]]
