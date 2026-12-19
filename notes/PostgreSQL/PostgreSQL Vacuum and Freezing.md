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

# PostgreSQL Vacuum and Freezing

> [!abstract] Job Board
> Deleting expired jobs leaves row versions that active snapshots may still need.[^lab19]

## Explain growth after a purge

Plain VACUUM makes eligible space reusable and updates the visibility map. It usually leaves the relation allocated. ANALYZE samples the distribution for planning. VACUUM FULL rewrites the table under an exclusive lock and needs headroom.

Autovacuum uses thresholds and scale factors. On a large high-churn table a small percentage still means many dead rows. Compare change rate, last successful vacuum and worker progress. Inspect old transactions and replication horizons before decreasing the threshold. An old snapshot can defeat faster scheduling.

### Freezing is a separate obligation
Transaction IDs wrap. Freezing old tuples lets them remain visible across that cycle. Track age of relfrozenxid even on quiet tables. PostgreSQL 19 adds priority scoring and parallel index vacuum work. Neither can make a still-visible tuple removable.[^lab19]

**Pattern** · Inspect estimates and transaction age together. Save the example as `postgresql-vacuum-and-freezing.sql` and run it in a fresh scratch session.

```sql
-- Inspect estimates and transaction age together.
SELECT s.relname,n_live_tup,n_dead_tup,last_autovacuum,
 age(c.relfrozenxid) AS xid_age
FROM pg_stat_user_tables s JOIN pg_class c ON c.oid=s.relid
ORDER BY xid_age DESC LIMIT 10;
```

**Read the result** · An empty result means no visible user tables here. These are estimates. Compare repeated observations with pg_stat_progress_vacuum and backend_xmin in pg_stat_activity. A hot table with few all-visible pages may still require heap reads on a covering plan.[^lab19]

> [!ai] Verified on 2026-12-15
> Ran the SQL above on PostgreSQL 19.0 (Debian 19.0-1.pgdg12+1). Only the displayed SQL was run for this example.

## Check yourself

> [!question]- Why did disk usage stay high after a purge and vacuum?
> Plain vacuum normally retains reusable pages inside the relation. A rewrite has different locking and space costs.

> [!question]- Why did an index-only plan regress during heavy editing?
> Changes clear visibility information. Until vacuum can mark pages all-visible, the executor must check heap tuples.

## Related

[[SQL Indexes]] · [[PostgreSQL Index Methods and Visibility]]

[^lab19]: [[src 2026-12-15 postgresql server and operations]] · PostgreSQL 19.0, checked 2026-12-15.

> [!lesson-nav] PostgreSQL · 4 of 21
> [[PostgreSQL Locks and Deadlocks|← Previous]] · [[_PostgreSQL|Topic map]] · [[PostgreSQL Explain Analyze and Buffers|Next → Explain Analyze and Buffers]]
