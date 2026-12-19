---
type: howto
status: draft
sources: ["[[src 2026-12-15 sql language and queries]]", "[[src 2026-11-29 sql docs]]"]
created: 2026-11-29
updated: 2026-12-15
verified:
review_after: 2027-05-29
generated_by: "claude-opus-5-5 · high · Claude Code (T3 Code)"
levels: [mid, senior]
aliases: [schema migration, up down migration, expand and contract, expand-contract, zero-downtime migration, lock_timeout, NOT VALID, CREATE INDEX CONCURRENTLY]
tags: [enriched, sql, migrations, postgresql, drizzle, deployment]
---

# SQL Migrations

> [!abstract] In one breath
> A migration is a versioned SQL script that changes the schema, applied once per database and recorded in a table.
> Zero-downtime changes use **expand → migrate → contract**: add the new shape next to the old one, move data and code over, and remove the old shape only when nothing uses it.

## The story

The job board wants to replace `jobs.remote boolean` with `work_mode` (`onsite`, `hybrid`, `remote`). There are 300,000 jobs, and the site can't go down.
During a deploy, old and new app versions run side by side. A plain `ALTER TABLE jobs RENAME COLUMN` breaks the old version mid-deploy.
And an `ALTER TABLE` that waits for a lock can freeze every query on `jobs` while it waits.

## The picture

```mermaid
flowchart TB
  E["1 · EXPAND<br/>ADD COLUMN work_mode (nullable)<br/>CHECK … NOT VALID"] --> D1["deploy: app writes<br/>both columns"]
  D1 --> B["2 · BACKFILL<br/>UPDATE in batches"]
  B --> V["3 · ENFORCE<br/>VALIDATE CONSTRAINT<br/>SET NOT NULL"]
  V --> D2["deploy: app reads<br/>work_mode only"]
  D2 --> C["4 · CONTRACT<br/>DROP COLUMN remote"]
```
*Every step is backward-compatible with the app version still running. The old column goes only after no deployed code touches it.*

> [!ai] Added context, not from a source
> Expand-contract (also called "parallel change") is a general deployment pattern. Neither the PostgreSQL nor the Drizzle docs name it. Each SQL step below uses documented PostgreSQL behaviour and was run on PostgreSQL 19.0. "`RENAME COLUMN` is instant but breaks running code" (in the table below) is general knowledge, not from the fetched pages.

## How it works

### 1. Migrations, up and down
A migration file holds the change (**up**) and, in many tools, its inverse (**down**).

```text
packages/db/migrations/
├─ 0004_work_mode_expand.up.sql      # ALTER TABLE jobs ADD COLUMN work_mode text; …
├─ 0004_work_mode_expand.down.sql    # ALTER TABLE jobs DROP COLUMN work_mode;
├─ 0005_work_mode_backfill.sql
├─ 0006_work_mode_enforce.up.sql
└─ 0007_drop_remote_contract.up.sql
```
A migration tool records which files ran (Drizzle uses the `drizzle.__drizzle_migrations` table) and runs only new ones.[^1]

**PostgreSQL runs DDL inside transactions.** `BEGIN; CREATE TABLE job_alerts (…); ROLLBACK;` leaves no table (verified). So a failed migration can roll back cleanly, unlike in databases where DDL commits implicitly.

> [!ai] Added context, not from a source
> "DDL commits implicitly in some databases" (MySQL, for example) is general knowledge. The PostgreSQL behaviour was verified by running it.

> [!warning] Down migrations rarely undo data
> `DROP COLUMN work_mode` as a "down" also deletes every value written since. Treat down files as a dev convenience. In production, roll **forward** with a new migration.

### 2. Why ALTER TABLE can take the site down
Many `ALTER TABLE` forms take an `ACCESS EXCLUSIVE` lock, the only lock mode that also blocks plain `SELECT`s.[^2] So the migration waits behind any long transaction that touched `jobs`, **and new queries on `jobs` then wait behind the migration** (shown below).

Real run: one open transaction had read `jobs`, a migration ran `ALTER TABLE jobs ADD COLUMN …`, and an app `SELECT … FROM jobs` then hit its 1 s statement timeout (`57014`) while the migration waited.

**Fix:** set `lock_timeout` in the migration's session, so it fails fast and you can retry later.[^3]
```sql
SET lock_timeout = '2s';                               -- give up instead of queueing everyone
ALTER TABLE jobs ADD COLUMN work_mode text;
-- if blocked: ERROR: canceling statement due to lock timeout (55P03); the app is unaffected (verified)
```
Don't set it in `postgresql.conf`, because that affects every session.[^3]

### 3. Fast and slow schema changes (PostgreSQL)

| Change | Cost on a big table | Safe pattern |
|---|---|---|
| `ADD COLUMN` nullable, or with a constant default | ✅ instant: metadata only[^4] | do it directly |
| `ADD COLUMN` with a volatile default (`clock_timestamp()`), stored generated or identity column | ❌ rewrites the table and its indexes[^4] | add it nullable, backfill, then set the default |
| change a column's type | ❌ usually rewrites the table[^4] | new column + backfill (expand-contract) |
| `ADD CONSTRAINT … CHECK / FOREIGN KEY` | ❌ scans the table while blocking writes[^5] | `NOT VALID`, then `VALIDATE CONSTRAINT` |
| `SET NOT NULL` | ❌ full scan | prove it with a valid `CHECK (col IS NOT NULL)` first: the scan is skipped[^6] |
| `CREATE INDEX` | ❌ blocks writes for the whole build[^7] | `CREATE INDEX CONCURRENTLY` |
| `DROP COLUMN` | ✅ quick: the column becomes invisible, and space is reclaimed later[^8] | only after code stops using it |
| `RENAME COLUMN` | ✅ instant | ❌ breaks running code: expand-contract instead |

### 4. The work_mode migration, step by step

**Step 1: expand** (`0004_work_mode_expand.up.sql`)
```sql
SET lock_timeout = '2s';
ALTER TABLE jobs ADD COLUMN work_mode text;                       -- nullable: instant, old code ignores it
ALTER TABLE jobs ADD CONSTRAINT jobs_work_mode_check
  CHECK (work_mode IN ('onsite', 'hybrid', 'remote')) NOT VALID;  -- enforced for new writes, old rows not scanned
```
`NOT VALID` skips the scan, but new inserts and updates are checked straight away.[^5] Verified: inserting `'moon'` fails at once.
Then deploy app code that writes **both** `remote` and `work_mode`.

**Step 2: backfill in batches** (`0005_work_mode_backfill.sql`, repeat until 0 rows)
```sql
UPDATE jobs SET work_mode = CASE WHEN remote THEN 'remote' ELSE 'onsite' END
WHERE id IN (SELECT id FROM jobs WHERE work_mode IS NULL LIMIT 1000);   -- small batches = short row locks
```

**Step 3: enforce** (`0006_work_mode_enforce.up.sql`)
```sql
ALTER TABLE jobs VALIDATE CONSTRAINT jobs_work_mode_check;              -- SHARE UPDATE EXCLUSIVE: writes continue
ALTER TABLE jobs ADD CONSTRAINT jobs_work_mode_not_null CHECK (work_mode IS NOT NULL) NOT VALID;
ALTER TABLE jobs VALIDATE CONSTRAINT jobs_work_mode_not_null;
ALTER TABLE jobs ALTER COLUMN work_mode SET NOT NULL;                   -- scan skipped: the valid CHECK proves it
ALTER TABLE jobs DROP CONSTRAINT jobs_work_mode_not_null;               -- the column constraint now does the job
```
Validation needs only a `SHARE UPDATE EXCLUSIVE` lock, because other transactions already enforce the rule for new rows.[^5]
PostgreSQL 19 also accepts `ADD CONSTRAINT … NOT NULL work_mode NOT VALID` directly (verified on 19.0).[^6]
Then deploy code that reads only `work_mode`.

**Step 4: contract** (`0007_drop_remote_contract.up.sql`), once no running code touches `remote`
```sql
ALTER TABLE jobs DROP COLUMN remote;
```

### 5. Indexes without blocking writes
`CREATE INDEX CONCURRENTLY` lets writes continue, but it takes longer, does two table scans, and **can't run inside a transaction block**.[^7]
```sql
CREATE INDEX CONCURRENTLY jobs_title_idx ON jobs (title);
-- inside BEGIN … : ERROR: CREATE INDEX CONCURRENTLY cannot run inside a transaction block (verified)
```
If it fails, it leaves an `INVALID` index that still slows writes. Drop it and run it again.[^7]

### 6. Standard or PostgreSQL?
`ADD COLUMN`, `DROP COLUMN`, `SET DEFAULT` and `ADD CONSTRAINT` (CHECK, UNIQUE, PRIMARY KEY, REFERENCES) are standard. `NOT VALID`, `VALIDATE CONSTRAINT`, several changes in one `ALTER TABLE`, and all of `CREATE INDEX` are PostgreSQL.[^9][^10]

## Drizzle mirror

drizzle-kit diffs your TypeScript schema against the last snapshot and writes a **new SQL folder** for the change. It never writes a down file.[^11]
```bash
npx drizzle-kit generate --name work_mode    # → drizzle/20261129150649_work_mode/migration.sql
npx drizzle-kit migrate                      # applies pending folders, logs them in drizzle.__drizzle_migrations
npx drizzle-kit generate --custom --name backfill_work_mode   # empty file for hand-written SQL
npx drizzle-kit check                        # finds conflicting migrations across branches
```
Adding `workMode: text("work_mode", …)` produced exactly `ALTER TABLE "jobs" ADD COLUMN "work_mode" text;` (real output). The expand step is generated for you. Backfill, `NOT VALID` and validation go into `--custom` migrations.[^12]
The kit commands are `generate`, `migrate`, `push`, `pull`, `check`, `up`, `studio` and `export`. There is no down command, and v1 removed `drizzle-kit drop`.[^11][^13]

> [!warning] `drizzle-kit migrate` runs each migration in a transaction
> A custom migration containing `CREATE INDEX CONCURRENTLY` failed with "cannot run inside a transaction block" (drizzle-kit 1.0.0-rc.6, real run). Run concurrent index builds as a separate deploy step, for example with `psql`, outside the migrator.

> [!ai] Added context, not from a source
> The docs don't say the migrator wraps migrations in a transaction. That was observed from the error's stack (`NodePgSession.transaction`) in the run above.

> [!tip] `push` vs `generate`
> `drizzle-kit push` applies the diff straight to the database with no files. The docs call it best for rapid prototyping. For a shared production database, `generate` + `migrate` gives reviewable SQL.[^12]

## Gotchas

> [!warning] A migration is code that runs once
> Never edit a migration that has already run somewhere. Add a new one. Drizzle v1 applies "every local migration whose full folder name is missing from the database", so renaming a folder re-runs it.[^13]

## Prove the cutover before contraction

#level/senior A completed backfill can immediately fall behind an old writer. Deploy compatible writers first or keep both representations synchronized. Backfill bounded key ranges with a predicate that makes a second run safe. Reconcile differences after old writers drain, switch reads, then retain the old column through the rollback window.[^lab19]

**PostgreSQL 19.0 example** · Treat a missing new value as a mismatch too. Save the example as `sql-migrations.sql` and run it in a fresh scratch session.

```sql
-- Treat a missing new value as a mismatch too.
WITH jobs(remote,mode) AS (VALUES (true,'remote'),(false,NULL))
SELECT count(*) FROM jobs
WHERE mode IS DISTINCT FROM CASE WHEN remote THEN 'remote' ELSE 'office' END;
```

**Read the result** · One row disagrees. A plain inequality would miss NULL. If a new hybrid mode cannot map back to a boolean, postpone that value until rollback no longer needs the old representation.[^lab19]

> [!ai] Verified on 2026-12-15
> Ran the SQL above on PostgreSQL 19.0 (Debian 19.0-1.pgdg12+1). The fixture is independent of the full Job Board seed.

See [[SQL Constraints]].

## Check yourself

> [!question]- Why not just `RENAME COLUMN remote TO work_mode`?
> The rename is instant, but the old app version still running mid-deploy queries `remote` and breaks. Expand-contract keeps both shapes valid until the old code is gone.

> [!question]- What does `NOT VALID` buy you?
> The constraint applies to new writes at once without scanning existing rows. `VALIDATE CONSTRAINT` then checks old rows later under a lighter lock.

> [!question]- Why put `SET lock_timeout` in a migration?
> A waiting `ALTER TABLE` blocks every later query on the table. With a timeout it fails fast instead, and you retry when it's quiet.

> [!ai] Verified (2026-11-29, PostgreSQL 19.0, drizzle-kit/drizzle-orm 1.0.0-rc.6, psycopg 3.3.9)
> Steps 1–3 ran in order on the seeded table: the NOT VALID check rejected `'moon'`, the backfill left 0 NULLs, `SET NOT NULL` succeeded, and the down file removed the column. The lock-queue effect (`57014` on the app query) and `lock_timeout` (`55P03`) came from a Python script with three real connections. `NOT NULL … NOT VALID` was accepted by 19.0. drizzle-kit `generate`/`migrate` ran against the same database, and the transaction-wrapping failure was reproduced.

## Related

[[SQL Constraints]] · [[SQL Indexes]] · [[SQL Transactions and Isolation]] · [[src 2026-11-29 sql docs|Drizzle ORM sources]] · [[_PostgreSQL|PostgreSQL]] · [[_Job Board|Job Board]] (`packages/db/`)

[^1]: [[src 2026-11-29 sql docs]]: drizzle `pg/drizzle-kit-migrate` (how it works, applied migrations log)
[^2]: [[src 2026-11-29 sql docs]]: postgres `mvcc` (Table-Level Locks: ACCESS EXCLUSIVE)
[^3]: [[src 2026-11-29 sql docs]]: postgres `config` (`lock_timeout`)
[^4]: [[src 2026-11-29 sql docs]]: postgres `ALTER TABLE` (Notes: ADD COLUMN defaults, rewrites), `ddl` (Adding a Column)
[^5]: [[src 2026-11-29 sql docs]]: postgres `ALTER TABLE` (ADD table_constraint NOT VALID, VALIDATE CONSTRAINT, Notes)
[^6]: [[src 2026-11-29 sql docs]]: postgres `ALTER TABLE` (SET/DROP NOT NULL, NOT VALID for not-null constraints)
[^7]: [[src 2026-11-29 sql docs]]: postgres `CREATE INDEX` (Building Indexes Concurrently), `indices` (Introduction)
[^8]: [[src 2026-11-29 sql docs]]: postgres `ALTER TABLE` (Notes: DROP COLUMN)
[^9]: [[src 2026-11-29 sql docs]]: postgres `ALTER TABLE` (Compatibility)
[^10]: [[src 2026-11-29 sql docs]]: postgres `CREATE INDEX` (Compatibility)
[^11]: [[src 2026-11-29 sql docs]]: drizzle `pg/kit-overview`, `pg/drizzle-kit-generate`
[^12]: [[src 2026-11-29 sql docs]]: drizzle `pg/migrations` (options 2–4), `pg/kit-custom-migrations`
[^13]: [[src 2026-11-29 sql docs]]: drizzle `pg/upgrade-v1` (drop removed, folder names, `check`)

[^lab19]: [[src 2026-12-15 sql language and queries]] · PostgreSQL 19.0, checked 2026-12-15.

> [!lesson-nav] SQL · 19 of 20
> [[SQL Merge and Upserts|← Previous]] · [[_SQL|Topic map]] · [[SQL What Is New|Next → What Is New]]
