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

# PostgreSQL Logical Replication and Cutovers

> [!abstract] Job Board
> An analytics cluster needs applications without copying the whole server.[^lab19]

## Move selected data without losing identity

A publication describes the source tables and actions. A subscription normally copies initial data and then applies changes. Row filters and column lists constrain the feed. Treat writes on the subscriber as possible conflicts.

UPDATE and DELETE need a replica identity to find the old row. The default normally uses a primary key. A suitable unique index can serve instead. FULL uses old row values and may increase lookup work. Ensure required identity fields survive the published projection. Schema DDL must be coordinated separately, often adding compatible subscriber columns first.

### Sequence cutover in 19
PostgreSQL 19 can publish all sequences and synchronize their values at initial copy. REFRESH PUBLICATION picks up new sequences. REFRESH SEQUENCES resynchronizes known ones. Incremental advances do not continuously stream. Quiesce writers, finish catch-up, synchronize sequences, verify next-key safety and transfer write authority once.[^lab19]

**Pattern** · Inspect identity and publication membership without creating a subscriber. Save the example as `postgresql-logical-replication-and-cutovers.sql` and run it in a fresh scratch session.

```sql
-- Inspect identity and publication membership without creating a subscriber.
SELECT relname,relreplident FROM pg_class
WHERE relkind='r' AND relnamespace='public'::regnamespace;
SELECT pubname,schemaname,tablename FROM pg_publication_tables;
SELECT slot_name,active,restart_lsn,confirmed_flush_lsn
FROM pg_replication_slots WHERE slot_type='logical';
```

**Read the result** · Default identity alone does not prove a primary key exists. Inspect actual keys before enabling updates. Monitor inactive slots and retained WAL throughout migration. Test a schema change and an unplanned subscriber restart before the final write freeze.[^lab19]

> [!ai] Verified on 2026-12-15
> Ran the SQL above on PostgreSQL 19.0 (Debian 19.0-1.pgdg12+1). Only the displayed SQL was run for this example.

## Check yourself

> [!question]- What selects the tables sent by logical replication?
> The publisher defines a publication. The subscriber subscribes to the selected stream.

> [!question]- Which refresh handles advances on an already known sequence?
> REFRESH SEQUENCES synchronizes known sequences. REFRESH PUBLICATION handles newly added ones.

## Related

[[SQL Tables and Keys]] · [[PostgreSQL Physical Replication and Failover]]

[^lab19]: [[src 2026-12-15 postgresql server and operations]] · PostgreSQL 19.0, checked 2026-12-15.

> [!lesson-nav] PostgreSQL · 20 of 21
> [[PostgreSQL Standby Reads and WAIT|← Previous]] · [[_PostgreSQL|Topic map]] · [[PostgreSQL What Is New|Next → What Is New]]
