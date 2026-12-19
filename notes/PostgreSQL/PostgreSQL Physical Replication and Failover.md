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

# PostgreSQL Physical Replication and Failover

> [!abstract] Job Board
> A primary disappears just after acknowledging an offer.[^lab19]

## Choose what commit must wait for

Physical streaming sends WAL for the cluster. Asynchronous replication allows a gap between local commit and remote persistence. Synchronous replication can wait for named standbys, reducing that gap at the cost of latency and availability.

With synchronous standbys configured, remote_write waits for an operating-system write, on waits for durable remote flush, and remote_apply waits for replay. local waits for local flush only. FIRST chooses priority standbys and ANY accepts a quorum. A missing required quorum can stall commits.

### Promotion is a change of authority
Fence the old writer before directing writes to the promoted standby. Compare durable and replay positions, account for possible missing commits, promote one authority and update routing. Old timelines can diverge. Rejoin the former primary through a suitable rewind or a new base backup. A slot holds needed WAL for a consumer and can fill storage during a long outage.[^lab19]

**Pattern** · Compare stages per connected sender on the primary. Save the example as `postgresql-physical-replication-and-failover.sql` and run it in a fresh scratch session.

```sql
-- Compare stages per connected sender on the primary.
SELECT application_name,state,sync_state,
 pg_wal_lsn_diff(sent_lsn,write_lsn) AS transport_bytes,
 pg_wal_lsn_diff(write_lsn,flush_lsn) AS pending_flush,
 pg_wal_lsn_diff(flush_lsn,replay_lsn) AS pending_apply
FROM pg_stat_replication;
```

**Read the result** · An unreplicated lab returns no senders. These differences measure bytes, not seconds. Confirm direct versus cascading topology. A large flush-to-replay gap can mean a durable standby is still serving stale results. Check primary WAL growth and slot restart positions independently.[^lab19]

> [!ai] Verified on 2026-12-15
> Ran the SQL above on PostgreSQL 19.0 (Debian 19.0-1.pgdg12+1). Only the displayed SQL was run for this example.

## Check yourself

> [!question]- What does a physical standby receive?
> WAL changes for the cluster. It follows the physical history of its primary.

> [!question]- How can a disconnected consumer exhaust primary disk?
> A replication slot can retain needed WAL while progress stops. Monitor retention separately from connected senders.

## Related

[[SQL Transactions and Isolation]] · [[PostgreSQL Standby Reads and WAIT]]

[^lab19]: [[src 2026-12-15 postgresql server and operations]] · PostgreSQL 19.0, checked 2026-12-15.

> [!lesson-nav] PostgreSQL · 18 of 21
> [[PostgreSQL WAL and Point in Time Recovery|← Previous]] · [[_PostgreSQL|Topic map]] · [[PostgreSQL Standby Reads and WAIT|Next → Standby Reads and WAIT]]
