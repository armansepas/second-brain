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

# PostgreSQL Standby Reads and WAIT

> [!abstract] Job Board
> An employer posts a job and immediately gets a missing page from a replica.[^lab19]

## Carry a commit position across requests

PostgreSQL 19 WAIT can delay a read until a specific log position is reached. Capture pg_current_wal_insert_lsn on the primary after the successful commit and pass the token with the request. An earlier token might omit the commit record.

Use standby_replay on the chosen standby before acquiring the read snapshot. standby_write and standby_flush represent weaker milestones for visibility. primary_flush operates on a primary. Supply a finite nonzero TIMEOUT. NO_THROW reports a status for timeout so a caller can fall back to the authoritative primary.

### Keep the token tied to its history
WAIT compares numeric positions without validating timeline ancestry. After promotion revalidate routing and token lineage. A pending standby wait can be rejected when the session already holds locks or a snapshot. Run it first on the connection that will serve the read.[^lab19]

**Pattern** · Exercise the primary-only mode with an already flushed position in psql. Save the example as `postgresql-standby-reads-and-wait.sql` and run it in a fresh scratch session.

```sql
-- Exercise the primary-only mode with an already flushed position in psql.
SELECT pg_current_wal_flush_lsn() AS target \gset
WAIT FOR LSN :'target' WITH (MODE 'primary_flush', TIMEOUT '1s', NO_THROW);
```

**Read the result** · The primary reports success. For a replica, substitute the post-commit token and standby_replay, then read on that same standby only on success. A zero timeout means an unbounded wait. A pool that switches servers between the wait and the query loses the guarantee.[^lab19]

> [!ai] Verified on 2026-12-15
> Ran the SQL above on PostgreSQL 19.0 (Debian 19.0-1.pgdg12+1).

## Verify the stale read

```mermaid
sequenceDiagram
  participant C as Client
  participant P as Primary
  participant S as Standby
  C->>P: Insert job and commit
  P-->>C: Post-commit position
  C->>S: Wait for replay with a deadline
  alt Target applied
    C->>S: Read on this standby
  else Deadline expired
    C->>P: Read from the primary
  end
```
*Replay must precede the read snapshot on the selected history.*[^lab19]

> [!ai] Streaming test · PostgreSQL 19.0
> I initialized a physical standby from a base backup, paused replay at two rows, committed row 3 on the primary and captured its insert LSN. The standby still counted 2. A 200 ms wait returned `timeout`. After replay resumed, waiting on the same token with a three-second budget returned `success` and the next count was 3. These deadlines are test inputs, not latency targets.

## Check yourself

> [!question]- What does a replay position establish?
> WAL through that position has been applied. A fresh snapshot on that history can observe the committed change.

> [!question]- Why is a numerically larger LSN after failover insufficient?
> WAIT compares numeric positions. A divergent timeline may reach that number without containing the original transaction.

## Related

[[SQL Transactions and Isolation]] · [[PostgreSQL Physical Replication and Failover]]

[^lab19]: [[src 2026-12-15 postgresql server and operations]] · PostgreSQL 19.0, checked 2026-12-15.

> [!lesson-nav] PostgreSQL · 19 of 21
> [[PostgreSQL Physical Replication and Failover|← Previous]] · [[_PostgreSQL|Topic map]] · [[PostgreSQL Logical Replication and Cutovers|Next → Logical Replication and Cutovers]]
