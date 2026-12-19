---
type: concept
status: draft
sources: ["[[src 2026-12-15 postgresql server and operations]]", "[[src 2026-12-15 sql language and queries]]"]
created: 2026-12-15
updated: 2026-12-15
verified:
review_after: 2027-01-15
generated_by: "gpt-6.3-astra · medium · Codex (T3 Code)"
levels: [senior]
aliases: []
tags: [postgresql, enriched, concept]
---

# PostgreSQL What Is New

> [!abstract] PostgreSQL 19.0 · released 2026-11-19 · checked 2026-12-15
> The existing SQL material already ran on 19.0. This is the first dedicated server checkpoint. Use the 18 → 19 comparison below to decide which production assumptions to retest.[^1]

## Reclaim space during writes

Plain vacuum reuses space. A rewrite can return it to the operating system. PostgreSQL 19 adds REPACK, retaining CLUSTER and VACUUM FULL for compatibility. Concurrent repacking captures writes during the main copy and takes ACCESS EXCLUSIVE for the final swap. Allow space for the replacement and monitor competing DDL.[^1]

```sql
-- Disposable database, autocommit. Use an ordinary logged table with a key.
CREATE TABLE sb_repack(id int PRIMARY KEY);
INSERT INTO sb_repack SELECT generate_series(1,100);
DELETE FROM sb_repack WHERE id<=90;
REPACK (CONCURRENTLY) sb_repack;
SELECT count(*) FROM sb_repack;
DROP TABLE sb_repack;
```

> [!ai] Verified on PostgreSQL 19.0
> The rewrite completed with ten rows remaining. This tiny test verifies syntax and preservation of survivors. It cannot establish a production lock duration or space saving.

Concurrent mode excludes unlogged tables and partitioned parents and needs an appropriate key or index-based replica identity. Check [[PostgreSQL Vacuum and Freezing#Explain growth after a purge]] and [[PostgreSQL Online Schema Changes#Stage validation and bound waiting]] before scheduling it.[^1]

## Replication changes

| Feature in 19 | Earlier assumption to revisit | Upgrade exercise |
|---|---|---|
| WAIT FOR LSN | Immediate replica reads can be stale | Carry a post-commit position, wait for replay and handle timeouts in [[PostgreSQL Standby Reads and WAIT#Verify the stale read]] |
| Sequence synchronization | Identity values in rows and sequence state move separately | Test initial copy and a final explicit refresh in [[PostgreSQL Logical Replication and Cutovers#Sequence cutover in 19]] |
| Enabling logical replication from wal_level replica | A server restart was part of the rollout | Check prerequisites and slot capacity before relying on the new transition. See [[PostgreSQL Logical Replication and Cutovers#Move selected data without losing identity]] |

These changes do not guarantee continuous sequence updates or a shared history after failover.[^1]

## Planner and maintenance changes

- PostgreSQL 19 adds `pg_plan_advice` to describe and influence plan choices and `pg_stash_advice` to apply stored advice. Reproduce a regression with [[PostgreSQL Prepared Plans#Evidence from the same parameter]] before pinning a decision. Retest after a distribution change.[^1]
- Autovacuum can prioritize work and parallelize index cleanup. Compare vacuum progress and the oldest snapshot before attributing a backlog to worker count. See [[PostgreSQL Vacuum and Freezing#Freezing is a separate obligation]].[^1]
- [[SQL What Is New]] demonstrates IGNORE NULLS and ON CONFLICT DO SELECT. Both examples require PostgreSQL 19 support.[^2]

## Search compatibility

Stemming reduces inflected words to searchable forms. PostgreSQL 19 changed stemmers including English and Dutch. A stored document vector built before the upgrade can therefore disagree with a freshly parsed search term. Compare a fixed list of real queries and expected job ids across the upgrade. See [[PostgreSQL Full Text Search#Separate matching from ranking]].[^1]

> [!ai] Upgrade rehearsal
> Compare the old stored vectors with freshly computed vectors from the same source text. Rebuilding an index on a stored column reads the stored values again. Recompute affected vectors before judging whether the new search behavior is correct.

## Upgrade checks

Test restores of older dumps that used `standard_conforming_strings = off`. PostgreSQL 19 requires the setting on. Recreate affected dumps with a compatible current tool. Test clients that depend on RADIUS because server support was removed. Check [migration incompatibilities](https://www.postgresql.org/docs/19/release-19.html#RELEASE-19-MIGRATION) before choosing dump/restore, pg_upgrade or a logical migration.[^1]

## History

- 18 → 19 · Temporal constraints arrived in PostgreSQL 18. The new 19 documentation section explains an existing capability. See [[PostgreSQL Ranges and Temporal Keys#A temporal foreign key]].[^2]
- 2026-12-15 · Compared the 19.0 baseline in [[src 2026-11-29 sql docs]] with 19.0. No later stable version found. The dedicated server lessons and bank are new to this vault.

## Next check

Compare [stable releases](https://www.postgresql.org/docs/current/release.html) to [19.0](https://www.postgresql.org/docs/19/release-19.html). Review intervening minor fixes and migration warnings, repeat the standby and rewrite experiments, then refresh [[_PostgreSQL Interview|the relevant questions]].

[^1]: [[src 2026-12-15 postgresql server and operations]]
[^2]: [[src 2026-12-15 sql language and queries]]

> [!lesson-nav] PostgreSQL · 21 of 21
> [[PostgreSQL Logical Replication and Cutovers|← Previous]] · [[_PostgreSQL|Topic map]] · [[_PostgreSQL Interview|Next → PostgreSQL Interview]]
