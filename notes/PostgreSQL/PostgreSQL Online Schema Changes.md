---
type: concept
status: draft
sources: ["[[src 2026-12-15 postgresql server and operations]]", "[[src 2026-12-15 sql language and queries]]"]
created: 2026-12-15
updated: 2026-12-15
verified:
review_after: 2027-06-15
generated_by: "gpt-6.3-astra · medium · Codex (T3 Code)"
levels: [senior]
aliases: []
tags: [postgresql, enriched, concept]
---

# PostgreSQL Online Schema Changes

> [!abstract] Job Board
> Adding a required job slug can place an exclusive request behind an old report.[^lab19]

## Stage validation and bound waiting

A short lock_timeout bounds each acquisition attempt, while statement_timeout bounds total statement time. A timeout aborts the statement and can require transaction rollback. Keep the exclusive phase short.

Expand first, deploy compatible code, backfill in committed batches and stop old writers. A CHECK NOT VALID enforces new writes while skipping the initial historical scan. VALIDATE CONSTRAINT checks existing rows with SHARE UPDATE EXCLUSIVE. A validated non-null proof can let SET NOT NULL skip its scan while still taking a strong lock.

### Build a unique key without a long write outage
CREATE UNIQUE INDEX CONCURRENTLY runs outside a transaction block, scans more than once and can wait for old snapshots. A failed build can leave an invalid index with write overhead and possible uniqueness enforcement. Inspect indisvalid and indisready, correct duplicates, then remove or rebuild the failed artifact before retrying.[^lab19]

**Pattern** · Separate the phases so locks are actually released. Save the example as `postgresql-online-schema-changes.sql` and run it in a fresh scratch session.

```sql
-- Separate the phases so locks are actually released.
CREATE TEMP TABLE jobs(id int,slug text);
INSERT INTO jobs VALUES (1,NULL);
SET lock_timeout='1s';
ALTER TABLE jobs ADD CONSTRAINT slug_present CHECK(slug IS NOT NULL) NOT VALID;
UPDATE jobs SET slug='job-'||id WHERE slug IS NULL;
ALTER TABLE jobs VALIDATE CONSTRAINT slug_present;
ALTER TABLE jobs ALTER COLUMN slug SET NOT NULL;
SELECT convalidated FROM pg_constraint WHERE conrelid='jobs'::regclass AND conname='slug_present';
RESET lock_timeout;
```

**Read the result** · The check is validated. The fixture demonstrates scan staging only. For a live unique key attach a qualifying plain unique B-tree with ADD CONSTRAINT USING INDEX. A partial index cannot become a normal unique constraint. Partitioned parents require separate planning for child builds.[^lab19]

> [!ai] Verified on 2026-12-15
> Ran the SQL above on PostgreSQL 19.0 (Debian 19.0-1.pgdg12+1). Only the displayed SQL was run for this example.

## Check yourself

> [!question]- Does NOT VALID allow new invalid writes?
> No. The historical scan is postponed. New or updated rows must satisfy the check.

> [!question]- Can an online partial unique index be attached as a normal unique constraint?
> No. The qualifying index must cover the table and meet the plain unique B-tree requirements.

## Related

[[SQL Migrations]] · [[PostgreSQL Monitoring and Incident Triage]]

[^lab19]: [[src 2026-12-15 postgresql server and operations]] · PostgreSQL 19.0, checked 2026-12-15.

> [!lesson-nav] PostgreSQL · 16 of 21
> [[PostgreSQL Monitoring and Incident Triage|← Previous]] · [[_PostgreSQL|Topic map]] · [[PostgreSQL WAL and Point in Time Recovery|Next → WAL and Point in Time Recovery]]
