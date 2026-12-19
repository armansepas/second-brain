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

# PostgreSQL Monitoring and Incident Triage

> [!abstract] Job Board
> The application pool is full and CPU is quiet.[^lab19]

## Follow the wait chain

Separate time waiting for a pool slot from time inside PostgreSQL. A queued client without a backend is invisible in pg_stat_activity. On the server, state describes the backend while wait_event_type and wait_event describe its current wait.

An active statement may be waiting for a lock, storage or another process. Idle in transaction means no query is running but an open transaction remains. Compare xact_start with query_start and state_change. For an idle backend the query text shows its last query. Access to other users’ details depends on privilege.

### From symptom to owner
Follow pg_blocking_pids from each waiter to the root and check whether several waiters share it. A queued exclusive lock can itself delay compatible readers behind it. Correlate the root with application_name and the transaction owner. Cancelling a statement differs from ending a session and an idle transaction has no running statement to cancel.[^lab19]

**Pattern** · Sample outside a long monitoring transaction. Save the example as `postgresql-monitoring-and-incident-triage.sql` and run it in a fresh scratch session.

```sql
-- Sample outside a long monitoring transaction.
SELECT pid,application_name,state,wait_event_type,wait_event,
 clock_timestamp()-xact_start AS transaction_age,
 pg_blocking_pids(pid) AS blockers
FROM pg_stat_activity
WHERE datname=current_database() AND pid<>pg_backend_pid()
ORDER BY xact_start NULLS LAST;
```

**Read the result** · No rows means no other visible session in this database at that instant. Repeat across the incident. If lock waits dominate, locate the transaction boundary. For I/O waits correlate plan reads and temporary files. For no server demand inspect the application pool queue.[^lab19]

> [!ai] Verified on 2026-12-15
> Ran the SQL above on PostgreSQL 19.0 (Debian 19.0-1.pgdg12+1). Only the displayed SQL was run for this example.

## Check yourself

> [!question]- Does active mean a backend is consuming CPU?
> No. An active query may be waiting. Inspect the wait event independently.

> [!question]- How would you distinguish a lock convoy from widespread slow storage?
> Sample wait types and blocker arrays over time. Shared root blockers support contention. I/O waits call for plan and storage evidence.

## Related

[[SQL Transactions and Isolation]] · [[PostgreSQL Locks and Deadlocks]]

[^lab19]: [[src 2026-12-15 postgresql server and operations]] · PostgreSQL 19.0, checked 2026-12-15.

> [!lesson-nav] PostgreSQL · 15 of 21
> [[PostgreSQL Connection Pools and Session State|← Previous]] · [[_PostgreSQL|Topic map]] · [[PostgreSQL Online Schema Changes|Next → Online Schema Changes]]
