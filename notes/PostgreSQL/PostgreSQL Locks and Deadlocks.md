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

# PostgreSQL Locks and Deadlocks

> [!abstract] Job Board
> An offer worker holds job 7 and wants job 8 while another holds 8 and wants 7.[^lab19]

## Trace a blocked writer

That cycle is a deadlock. PostgreSQL aborts a participant with 40P01. Acquire shared resources in a consistent key order and request the strongest mode needed first.

FOR UPDATE conflicts with all row lockers. FOR NO KEY UPDATE allows KEY SHARE, which protects key identity. FOR SHARE allows peer shared locks but conflicts with updates. Ordinary SELECT can read a prior version. NOWAIT reports contention immediately and SKIP LOCKED omits locked rows. Neither option removes the table lock requirement.



### When no row exists
A row lock on an empty result protects nothing. Lock the parent or coordinate all writers with a common advisory key. Transaction advisory locks end with the transaction. Session advisory locks can survive rollback and leak into the next pooled request.[^lab19]

**Pattern** · Pin the parent, then inspect this backend’s relation locks. Run `postgresql-locks-and-deadlocks.sql` in a fresh scratch session.

```sql
-- Pin the parent, then inspect this backend’s relation locks.
BEGIN;
CREATE TEMP TABLE jobs(id int PRIMARY KEY);
INSERT INTO jobs VALUES (7),(8);
SELECT id FROM jobs ORDER BY id FOR NO KEY UPDATE;
SELECT mode FROM pg_locks WHERE pid=pg_backend_pid() AND relation='jobs'::regclass;
SELECT pg_try_advisory_xact_lock(42,7);
ROLLBACK;
```

**Read the result** · The advisory call returns true in this isolated session. The relation list includes locks from creating the fixture. Granted row locks usually live on disk, so a missing tuple record in pg_locks is inconclusive. Inspect pg_blocking_pids for the waiting session.[^lab19]

> [!ai] Verified on 2026-12-15
> Ran the SQL above on PostgreSQL 19.0 (Debian 19.0-1.pgdg12+1). The single-session example illustrates the mechanism. Operational scenarios below are reasoning exercises.

## Check yourself

> [!question]- What distinguishes a deadlock from a long wait?
> A deadlock contains a dependency cycle. An ordinary wait can finish when the holder releases its lock.

> [!question]- Does an empty tuple-lock list disprove a blocked update?
> No. Granted row locks are normally stored on disk. Look at the waiter's blockers and transaction-id waits.

## Related

[[SQL Transactions and Isolation]] · [[PostgreSQL Monitoring and Incident Triage]]

[^lab19]: [[src 2026-12-15 postgresql server and operations]] · PostgreSQL 19.0, checked 2026-12-15.
