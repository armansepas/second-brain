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

# PostgreSQL Connection Pools and Session State

> [!abstract] Job Board
> A deployment doubles application processes temporarily.[^lab19]

## Budget backends across the fleet

A pool caps connections per process, while max_connections applies to the server. Count every live replica of the app, background worker and migration client. Reserve operational headroom and subtract privileged slots before assigning a budget.

Session pooling keeps one backend for a client. Transaction pooling can assign another backend after commit. Session SET values, prepared statements, temporary objects and session advisory locks belong to a backend. Do not assume the next transaction sees them unless the pool explicitly provides that behavior.

### Memory multiplies too
work_mem applies to individual operations such as sorts. A query can have several such operations, parallel workers can multiply usage, and hash operations can use a separate multiplier. A connection ceiling alone cannot guarantee a memory ceiling. Increase targeted settings locally after measuring spills and concurrency.[^lab19]

**Pattern** · Compare a transaction-local setting with the surrounding session. Save the example as `postgresql-connection-pools-and-session-state.sql` and run it in a fresh scratch session.

```sql
-- Compare a transaction-local setting with the surrounding session.
SELECT current_setting('work_mem'),pg_backend_pid();
BEGIN;
SET LOCAL work_mem='16MB';
SELECT current_setting('work_mem'),pg_backend_pid();
COMMIT;
SELECT current_setting('work_mem'),pg_backend_pid();
```

**Read the result** · The middle value is 16MB and the original value returns after commit. On a direct connection the PID stays fixed. With 80 ordinary slots left and eight simultaneous app processes, ten per process consumes the whole budget. Leave capacity for reconnects and background jobs.[^lab19]

> [!ai] Verified on 2026-12-15
> Ran the SQL above on PostgreSQL 19.0 (Debian 19.0-1.pgdg12+1). Only the displayed SQL was run for this example.

## Check yourself

> [!question]- Where is a PostgreSQL session setting stored?
> On the backend connection. An application request may not own that backend after commit.

> [!question]- Why is a tenant stored with plain SET risky under reuse?
> A later request may inherit that backend’s state. Scope trusted identity to the transaction and test reset behavior across borrowers.

## Related

[[SQL Transactions and Isolation]] · [[PostgreSQL Roles and Row Security]]

[^lab19]: [[src 2026-12-15 postgresql server and operations]] · PostgreSQL 19.0, checked 2026-12-15.

> [!lesson-nav] PostgreSQL · 14 of 21
> [[PostgreSQL Roles and Row Security|← Previous]] · [[_PostgreSQL|Topic map]] · [[PostgreSQL Monitoring and Incident Triage|Next → Monitoring and Incident Triage]]
