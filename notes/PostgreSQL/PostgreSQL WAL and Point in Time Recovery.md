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

# PostgreSQL WAL and Point in Time Recovery

> [!abstract] Job Board
> A valid delete removed all applications at noon.[^lab19]

## Prove a recovery target is reachable

A replica can faithfully repeat that mistake. Write-ahead logging (WAL) records changes before modified data pages are written. Crash recovery can replay logged changes after a checkpoint. Point-in-time recovery (PITR) instead starts from a physical backup and replays archived WAL to a chosen boundary.

An LSN is a position in the log. Insert, write and flush are distinct milestones. With synchronous_commit off, success can precede local durable flush. Recent acknowledged transactions may disappear on crash. This changes durability without deliberately breaking WAL ordering.

### Restore drill
Choose a backup completed before the target. Verify uninterrupted WAL from the start of the backup through the target and select the correct timeline. Restore to an isolated cluster, configure restore_command, a recovery target and target action, create recovery.signal and prevent application writes. Check the paused result against known jobs before any cutover.[^lab19]

**Pattern** · Observe positions on a primary. This is not a restore. Save the example as `postgresql-wal-and-point-in-time-recovery.sql` and run it in a fresh scratch session.

```sql
-- Observe positions on a primary. This is not a restore.
SELECT pg_current_wal_insert_lsn() AS inserted,
 pg_current_wal_lsn() AS written,pg_current_wal_flush_lsn() AS flushed;
SELECT archived_count,failed_count,last_archived_wal,last_failed_wal
FROM pg_stat_archiver;
```

**Read the result** · Positions can change while sampled. A recent archive success cannot prove earlier continuity. Keep configuration and credentials backed up separately. Record the latest recoverable business event for the recovery point objective and time the full restore against the recovery time objective.[^lab19]

> [!ai] Verified on 2026-12-15
> Ran the SQL above on PostgreSQL 19.0 (Debian 19.0-1.pgdg12+1). Only the displayed SQL was run for this example.

## Check yourself

> [!question]- What makes logging write-ahead?
> WAL describing a change must be durable before the changed data page is persisted.

> [!question]- Why might perfect WAL retention still leave a server unable to accept intended clients?
> WAL does not restore manually edited authentication and configuration files. Recover and validate those separately.

## Related

[[SQL Transactions and Isolation]] · [[PostgreSQL Physical Replication and Failover]]

[^lab19]: [[src 2026-12-15 postgresql server and operations]] · PostgreSQL 19.0, checked 2026-12-15.

> [!lesson-nav] PostgreSQL · 17 of 21
> [[PostgreSQL Online Schema Changes|← Previous]] · [[_PostgreSQL|Topic map]] · [[PostgreSQL Physical Replication and Failover|Next → Physical Replication and Failover]]
