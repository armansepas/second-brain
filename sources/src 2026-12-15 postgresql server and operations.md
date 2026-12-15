---
type: source
status: draft
sources: []
created: 2026-12-15
updated: 2026-12-15
verified:
review_after: 2027-06-15
generated_by: "gpt-6.3-astra · medium · Codex (T3 Code)"
levels: [senior]
aliases: []
tags: [postgresql, enriched, source]
---

# PostgreSQL · PostgreSQL 19.0

> [!abstract] Production behavior, concurrency and recovery for the Job Board. The baseline in [[src 2026-11-29 sql docs]] already used 19.0. No intervening stable release found on 2026-12-15.

The PostgreSQL Global Development Group · [19.0 manual](https://www.postgresql.org/docs/19/) · [released 2026-11-19](https://www.postgresql.org/docs/19/release-19.html) · fetched 2026-12-15 from the [release archive](https://ftp.postgresql.org/pub/source/v19.0/postgresql-19.0.tar.bz2). SHA-256 verified against the published checksum.

Local snapshot in `raw/2026-12-15 postgresql-enrich/postgresql-19.0/doc/src/sgml/`. These excerpts retain wording with markup and whitespace normalized. Each heading names the manual chapter and SGML file. SQL examples target PostgreSQL’s implementation.

## Version boundary

[Release 18](https://www.postgresql.org/docs/18/release-18.html) · “This is specified by WITHOUT OVERLAPS for PRIMARY KEY and UNIQUE, and by PERIOD for foreign keys, all applied to the last specified column.”

[Release 19](https://www.postgresql.org/docs/19/release-19.html) · “Add documentation section about temporal tables”

## [mvcc.sgml](https://www.postgresql.org/docs/19/mvcc.html)

> … query's execution. In effect, a SELECT query sees a snapshot of the database as of the instant the query begins to run. However, SELECT does see the effects of previous updates executed within its own transaction, even though they are not …

> … to the updated version of the row. The search condition of the command (the WHERE clause) is re-evaluated to see if the updated version of the row still matches the search condition. If so, the second updater proceeds with its operation …

> To guarantee true serializability PostgreSQL uses predicate locking, which means that it keeps locks which allow it to determine when a write would have had an impact on the result of a previous …

> It is important to retry the complete transaction, including all logic that decides which SQL to issue and/or which values to use. Therefore, PostgreSQL does not offer …

> It may also be advisable to retry deadlock failures. These have the SQLSTATE code 40P01 (deadlock_detected).

> Like all locks in PostgreSQL, a complete list of advisory locks currently held by any session can be found in the pg_locks system view.

## [select.sgml](https://www.postgresql.org/docs/19/sql-select.html)

> … selected rows that cannot be immediately locked are skipped. Skipping locked rows provides an inconsistent view of the data, so this is not suitable for general purpose work, but can be used to avoid lock contention with multiple consumers …

## [maintenance.sgml](https://www.postgresql.org/docs/19/maintenance.html)

> Vacuum maintains a visibility map for each table to keep track of which pages contain only tuples that are known to be visible to all active transactions (and …

> … warning messages when the database's oldest MXIDs reach one hundred million transactions from the wraparound point. And, just as in the XID case, if these warnings are ignored, the system will refuse to generate new MXIDs once there are …

> … and marks the space available for future reuse. However, it will not return the space to the operating system, except in the special case where one or more pages at the end of a table become entirely free and an exclusive table lock …

> … locks conflicting with a SHARE UPDATE EXCLUSIVE lock (e.g., ANALYZE) can effectively prevent autovacuums from ever completing.

## [perform.sgml](https://www.postgresql.org/docs/19/performance-tips.html)

> … total number of executions of the node, and the actual time and rows values shown are averages per-execution. This is done to make the numbers comparable with the way that the cost estimates are shown. Multiply by the loops value to get …

> … execution will also cause nodes to be executed more than once. This is also reported with the loops value. We can change some planner settings to make the planner pick a parallel plan for the above query:

> Estimated number of rows output by this plan node. Again, the node is assumed to be run to completion.

> … time=0.030..1.995 rows=7000.00 loops=1) Filter: (ten < 7) Rows Removed by Filter: 3000 Buffers: shared hit=345 Planning Time: 0.102 ms Execution Time: 2.145 ms These counts can be particularly valuable for filter conditions applied at …

## [explain.sgml](https://www.postgresql.org/docs/19/sql-explain.html)

> … ANALYZE option is used. Although EXPLAIN will discard any output that a SELECT would return, other side effects of the statement will happen as usual. If you wish to use EXPLAIN ANALYZE on an INSERT, UPDATE, DELETE, MERGE, CREATE TABLE AS, …

## [planstats.sgml](https://www.postgresql.org/docs/19/planner-stats.html)

> … functional dependencies are very cheap and efficient type of statistics, but their main limitation is their global nature (only tracking dependencies …

> This section introduces multivariate variant of MCV (most-common values) lists, a straightforward extension of the per-column statistics …

> … examples shown below use tables in the PostgreSQL regression test database. Note also that since ANALYZE uses random sampling while producing statistics, the results will change slightly after any new ANALYZE.

## [indices.sgml](https://www.postgresql.org/docs/19/indexes.html)

> … (x, y), and a query condition WHERE y = 7700, a B-tree index scan might be able to apply the skip scan optimization. This generally happens when the query planner expects that repeated WHERE x = N AND y = 7700 searches for every possible …

> … visible to all current and future transactions. This information is stored in a bit in the table's visibility map. An index-only scan, after finding a candidate index entry, checks the visibility map bit for the corresponding heap page. If …

> … shorthand for Block Range INdexes) store summaries about the values stored in consecutive physical block ranges of a table. Thus, they are most effective for columns whose values are well-correlated with the physical order of the table rows. …

> Like GiST, SP-GiST supports nearest-neighbor searches. For SP-GiST operator classes that support distance ordering, the corresponding operator is …

> A multicolumn GIN index can be used with query conditions that involve any subset of the index's columns. Unlike B-tree or GiST, index search effectiveness …

> … recognized as usable. Matching takes place at query planning time, not at run time. As a result, parameterized query clauses do not work with a partial index. For example a prepared query with a parameter might specify x < ? which will …

## [create_index.sgml](https://www.postgresql.org/docs/19/sql-createindex.html)

> … where the index build eventually fails. Also, if a failure does occur in the second scan, the invalid index continues to enforce its uniqueness constraint afterwards.

> … being built. Another difference is that a regular CREATE INDEX command can be performed within a transaction block, but CREATE INDEX CONCURRENTLY cannot.

## [ddl.sgml](https://www.postgresql.org/docs/19/ddl.html)

> … apply to constraint exclusion: Constraint exclusion is only applied during query planning, unlike partition pruning, which can also be applied during query execution.

> … partitioned tables: To create a unique or primary key constraint on a partitioned table, the partition keys must not include any expressions or function calls and the constraint's columns must include all of the partition key columns. …

> … owner is typically not subject to row security policies.) If no policy exists for the table, a default-deny policy is used, meaning that no rows are visible or can be modified. Operations that apply to the whole table, such as TRUNCATE …

> Superusers and roles with the BYPASSRLS attribute always bypass the row security system when accessing a table. Table owners normally bypass row security as well, though …

> When multiple policies apply to a given query, they are combined using either OR (for permissive policies, which are the default) or using AND (for restrictive policies). The OR behavior is similar to the rule that a given role …

> The following SQL creates a temporal table that can store application time: CREATE TABLE products ( product_no integer, price numeric, valid_at daterange );

## [json.sgml](https://www.postgresql.org/docs/19/datatype-json.html)

> … does not preserve white space, does not preserve the order of object keys, and does not keep duplicate object keys. If duplicate keys are specified in the input, only the last value is kept.

> A disadvantage of the jsonb_path_ops approach is that it produces no index entries for JSON structures not containing any values, such as {"a": {}}. If a search …

> The various containment and existence operators, along with all other JSON operators and functions are documented in .

## [func-json.sgml](https://www.postgresql.org/docs/19/functions-json.html)

> Returns the first JSON item returned by the JSON path for the specified JSON value, or NULL if there are no results. The parameters are the same as for jsonb_path_query.

## [textsearch.sgml](https://www.postgresql.org/docs/19/textsearch.html)

> GIN indexes are the preferred text search index type. As inverted indexes, they contain an index entry for each word (lexeme), with a compressed list of matching …

> PostgreSQL provides the functions to_tsquery, plainto_tsquery, phraseto_tsquery and websearch_to_tsquery for converting a query to the tsquery data type. to_tsquery offers access to more features than either plainto_tsquery …

> They provide no ordering (ranking) of search results, which makes them ineffective when thousands of matching documents are found.

## [rangetypes.sgml](https://www.postgresql.org/docs/19/rangetypes.html)

> In the text form of a range, an inclusive lower bound is represented by [ while an exclusive lower bound is represented by (. Likewise, an inclusive upper bound is represented …

> … because they represent many element values in a single range value, and because concepts such as overlapping ranges can be expressed clearly. The use of time and date ranges for scheduling purposes is the clearest example; but price ranges, …

## [create_table.sgml](https://www.postgresql.org/docs/19/sql-createtable.html)

> … create a unique btree index on the column or group of columns used in the constraint, or GiST if WITHOUT OVERLAPS was specified.

> If the last column is marked with PERIOD, it is treated in a special way. While the non-PERIOD columns are compared for equality (and there must be at least one of them), the …

## [create_policy.sgml](https://www.postgresql.org/docs/19/sql-createpolicy.html)

> … permission to select, insert, update, or delete rows that match the relevant policy expression. Existing table rows are checked against the expression specified in USING, while new rows that would be created via INSERT or UPDATE are checked …

## [monitoring.sgml](https://www.postgresql.org/docs/19/monitoring.html)

> … idling while in a transaction in this database, in milliseconds (this corresponds to the states idle in transaction and idle in transaction (aborted) in pg_stat_activity)

> The wait_event and state columns are independent. If a backend is in the active state, it may or may not be waiting on some event. If the state is active and …

## [config.sgml](https://www.postgresql.org/docs/19/runtime-config.html)

> Sets the base maximum amount of memory to be used by a query operation (such as a sort or hash table) before writing to temporary disk files. If this …

> Determines the maximum number of concurrent connections to the database server. The default is typically 100 connections, but might be less if your kernel settings will not …

> Unlike statement_timeout, this timeout can only occur while waiting for locks. Note that if statement_timeout is nonzero, it is rather pointless to set lock_timeout to the same or larger value, since …

## [wal.sgml](https://www.postgresql.org/docs/19/wal.html)

> … description can be found in most (if not all) books about transaction processing. Briefly, WAL's central concept is that changes to data files (where tables and indexes reside) must be written only after those changes have been logged, …

## [backup.sgml](https://www.postgresql.org/docs/19/backup.html)

> … successfully using continuous archiving (also called online backup by many database vendors), you need a continuous sequence of archived WAL files that extends back at least as far as the start time of your backup. So to get started, you should …

> … modifications made to the data in your PostgreSQL database, it will not restore changes made to configuration files (that is, postgresql.conf, pg_hba.conf and pg_ident.conf), since those are edited manually rather than through SQL operations. …

> The prior backup may be on an earlier timeline in the server's history, but must not require WAL beyond the point where the server switched away from that timeline. Otherwise, choose …

## [high-availability.sgml](https://www.postgresql.org/docs/19/high-availability.html)

> … mechanism for informing the old primary that it is no longer the primary. This is sometimes known as STONITH (Shoot The Other Node In The Head), which is necessary to avoid situations where both systems think they are the primary, which will …

> Setting synchronous_commit to remote_apply will cause each commit to wait until the current synchronous standbys report that they have replayed the transaction, making it …

> Beware that replication slots can cause the server to retain so many WAL segments that they fill up the space allocated for pg_wal.

> Cascading replication is currently asynchronous.

## [logical-replication.sgml](https://www.postgresql.org/docs/19/logical-replication.html)

> use ALTER SUBSCRIPTION ... REFRESH SEQUENCES to re-synchronize all sequences currently known to the subscription.

> The database schema and DDL commands are not replicated. The initial schema can be copied by hand using pg_dump --schema-only. Subsequent schema changes would need …

> If a replica identity other than FULL is set on the publisher side, a replica identity comprising the same or fewer columns must also be set on …

## [wait.sgml](https://www.postgresql.org/docs/19/sql-wait.html)

> WAIT compares only the numeric LSN; it has no notion of which timeline a WAL record belongs to. This matters when a standby continues recovery across …

> … Note that a lock taken by an earlier statement is still held at READ COMMITTED, even though its snapshot is gone, so a wait placed after such a statement is rejected even when the isolation level permits it.

> … standby_replay mode waits for the LSN to be replayed (applied to the database), which is useful to achieve read-your-writes consistency while using an async replica for reads and the primary for writes, provided that the target LSN is at or after …

## [alter_table.sgml](https://www.postgresql.org/docs/19/sql-altertable.html)

> … a new constraint to a table using the same constraint syntax as CREATE TABLE, plus the option NOT VALID, which is currently only allowed for foreign-key, CHECK, and not-null constraints.

> Attaching a partition acquires a SHARE UPDATE EXCLUSIVE lock on the parent table, in addition to the ACCESS EXCLUSIVE locks on the table being attached and on the default partition …

## [repack.sgml](https://www.postgresql.org/docs/19/sql-repack.html)

> … run with SHARE UPDATE EXCLUSIVE lock, and the ACCESS EXCLUSIVE lock is only acquired during the final phase to swap the table and index files. The data changes that took place during the creation of the new table and index files are captured …

## [release-19.sgml](https://www.postgresql.org/docs/19/release-19.html)

> New command that reclaims disk space and reorganizes table contents, which can improve query performance. REPACK (CONCURRENTLY) allows repacking without blocking …

> Support for read-your-writes consistency on standbys …

> Parallel autovacuum of table indexes and autovacuum prioritization through a new scoring system.

> … controlling query planner decisions …

## Further evidence by operation

[PgBouncer features](https://www.pgbouncer.org/features.html) · PgBouncer project, [1.26.2 released 2026-12-15](https://www.pgbouncer.org/changelog.html), fetched 2026-12-15. The transaction pooling contract reads “A server connection is assigned to a client only during a transaction.” This is a documentation comparison. The lab used direct connections.

- [sql-prepare](https://www.postgresql.org/docs/19/sql-prepare.html) · “… prepared statement that has parameters. The current rule for this is that the first five executions are done with custom plans and the average estimated cost of those plans is calculated. Then a …”
- [sql-set](https://www.postgresql.org/docs/19/sql-set.html) · “The effects of SET LOCAL last only till the end of the current transaction, whether committed or not. A special case is …”
- [view-pg-locks](https://www.postgresql.org/docs/19/view-pg-locks.html) · “… tuples are a lockable type of object, information about row-level locks is stored on disk, not in memory, and therefore row-level locks normally do not appear in this view. If a process is waiting …”
- [explicit-locking](https://www.postgresql.org/docs/19/explicit-locking.html) · “… acquires a lock of this mode on all tables on which one of the FOR UPDATE, FOR NO KEY UPDATE, FOR SHARE, or FOR KEY SHARE options is specified (in addition to ACCESS SHARE locks on any other …”
- [transaction-iso](https://www.postgresql.org/docs/19/transaction-iso.html) · “… query in a repeatable read transaction sees a snapshot as of the start of the first non-transaction-control statement in the transaction, not as of the start of the current statement within the …”
- [sql-createstatistics](https://www.postgresql.org/docs/19/sql-createstatistics.html) · “… are not currently used by the planner for selectivity estimations made for table joins. This limitation will likely be removed in a future version of PostgreSQL.”
- [indexes-index-only-scans](https://www.postgresql.org/docs/19/indexes-index-only-scans.html) · “… underlying requirement is that the index must physically store, or else be able to reconstruct, the original data value for each index entry. As a counterexample, GIN indexes cannot support index-only …”
- [routine-vacuuming](https://www.postgresql.org/docs/19/routine-vacuuming.html) · “… vacuum threshold, the table is vacuumed. The vacuum threshold is defined as: vacuum threshold = Minimum(vacuum max threshold, vacuum base threshold + vacuum scale factor * number of tuples) where …”
- [ddl-partitioning](https://www.postgresql.org/docs/19/ddl-partitioning.html) · “… percentage of a single partition, performance can be improved by using a sequential scan of that partition instead of using an index, which would require random-access reads scattered across the whole …”
- [ddl-rowsecurity](https://www.postgresql.org/docs/19/ddl-rowsecurity.html) · “Referential integrity checks, such as unique or primary key constraints and foreign key references, always bypass row security to …”
- [datatype-json](https://www.postgresql.org/docs/19/datatype-json.html) · “The default GIN operator class for jsonb supports queries with the key-exists operators ?, ?| and ?&, the containment operator …”
- [textsearch-controls](https://www.postgresql.org/docs/19/textsearch-controls.html) · “… weight labels apply to positions, not lexemes. If the input vector has been stripped of positions then setweight does nothing.”
- [logical-replication-restrictions](https://www.postgresql.org/docs/19/logical-replication-restrictions.html) · “Incremental sequence changes are not replicated. Although the data in serial or identity columns backed by sequences …”
- [sql-wait](https://www.postgresql.org/docs/19/sql-wait.html) · “WAIT compares only the numeric LSN; it has no notion of which timeline a WAL record belongs to. This matters when a standby continues recovery across an upstream …”
- [sql-wait](https://www.postgresql.org/docs/19/sql-wait.html) · “… Then an application could run WAIT with the lsn obtained from the primary after the commit. After that, the changes made on the primary should be guaranteed to be visible on the replica. postgres=# …”
- [sql-repack](https://www.postgresql.org/docs/19/sql-repack.html) · “The table lacks a primary key and index-based replica identity.”
- [sql-altertable](https://www.postgresql.org/docs/19/sql-altertable.html) · “The index cannot have expression columns nor be a partial index. Also, it must be a b-tree index with default sort ordering. These restrictions ensure that the index …”
- [continuous-archiving](https://www.postgresql.org/docs/19/continuous-archiving.html) · “… recovery configuration settings in postgresql.conf … and create a file recovery.signal in the cluster data directory. You might also want to temporarily modify pg_hba.conf to prevent ordinary …”
- [runtime-config-wal](https://www.postgresql.org/docs/19/runtime-config-wal.html) · “… indication to the client. Valid values are remote_apply, on (the default), remote_write, local, and off.”
- [runtime-config-resource](https://www.postgresql.org/docs/19/runtime-config-resource.html) · “… taken as kilobytes. The default value is four megabytes (4MB). Note that a complex query might perform several sort and hash operations at the same time, with each operation generally being allowed …”
- [warm-standby](https://www.postgresql.org/docs/19/warm-standby.html) · “The method ANY specifies a quorum-based synchronous replication and makes transaction commits wait until their WAL records are replicated to at …”
- [monitoring-stats](https://www.postgresql.org/docs/19/monitoring-stats.html) · “idle in transaction: The backend is in a transaction, but is not currently executing a query.”

## Release and session details

- [Release 19](https://www.postgresql.org/docs/19/release-19.html) · “The old commands have been retained for compatibility.” · “Remove RADIUS support” · “Force standard_conforming_strings to always be on in the database server”
- [Plan advice](https://www.postgresql.org/docs/19/pgplanadvice.html) · “The pg_plan_advice module allows key planner decisions to be described, reproduced, and altered”
- [Advisory locks](https://www.postgresql.org/docs/19/explicit-locking.html) · “Once acquired at session level, an advisory lock is held until explicitly released or the session ends.”
- [Release 19](https://www.postgresql.org/docs/19/release-19.html) · “Logical replication can now be enabled without a server restart when wal_level is set to replica.”
- [Release 19](https://www.postgresql.org/docs/19/release-19.html) · “The English, French, German, Lithuanian, Norwegian, Spanish, Swedish, and Turkish stemmers have also been updated and produce different stems for some words.”
