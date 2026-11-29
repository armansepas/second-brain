---
type: source
status: draft
sources: []
created: 2026-11-29
updated: 2026-11-29
verified:
review_after: 2027-05-29
generated_by: "claude-opus-5-5 · high · Claude Code (T3 Code)"
aliases: [SQL docs, PostgreSQL SQL docs]
tags: [sql, postgresql, drizzle, database]
---

# SQL docs

## Origin

- **What:** the SQL-language chapters of the official PostgreSQL 19 manual (for the standard parts and the PostgreSQL dialect), plus the Drizzle ORM docs pages used for the TypeScript mirror.
- **PostgreSQL:** SGML sources from `postgres/postgres`, branch `REL_19_STABLE`, path `doc/src/sgml/`, last docs commit `a841490cdf` (2026-11-26). Files: `query` (tutorial), `advanced` (tutorial: foreign keys, transactions), `ddl`, `dml`, `queries`, `func/func-subquery`, `indices`, `mvcc`, `datatype`, `features` (SQL conformance), `config` (only `lock_timeout` used), `release-19`, and the reference pages `CREATE TABLE`, `ALTER TABLE`, `CREATE INDEX`, `DROP INDEX`, `SELECT`, `INSERT`, `BEGIN`, `SET TRANSACTION`, `LOCK`.
- **PostgreSQL site:** https://www.postgresql.org/docs/19/ · **Author:** The PostgreSQL Global Development Group
- **PostgreSQL version at capture:** **19.0**, released 2026-11-19 (release notes). The test server was `PostgreSQL 19.0 (Debian 19.0-1.pgdg12+1)`.
- **Drizzle:** MDX from `drizzle-team/drizzle-orm-docs`, `main` at commit `b1b320d75b` (2026-11-27), path `src/content/docs/`. Pages: `pg/sql-schema-declaration`, `pg/indexes-constraints`, `pg/relations-schema-declaration`, `pg/relations`, `pg/joins`, `pg/select`, `pg/transactions`, `pg/migrations`, `pg/kit-overview`, `pg/drizzle-kit-generate`, `pg/drizzle-kit-migrate`, `pg/kit-custom-migrations`, `kit-migrations-for-teams`, `pg/column-types`, `pg/overview`, `pg/upgrade-v1`, `pg/v0-v1-changes`. `latest-releases.mdx` is only a component include, so the changelog came from npm instead.
- **Drizzle site:** https://orm.drizzle.team/docs · **Author:** Drizzle Team
- **Drizzle versions at capture (npm, 2026-11-29):** the docs target **v1**, installed with `drizzle-orm@rc` → `1.0.0-rc.6` (published 2026-11-20) and `drizzle-kit@rc` → `1.0.0-rc.6`. The `latest` tags are still `drizzle-orm 0.45.4` (2026-10-08) and `drizzle-kit 0.31.11`.
- **Raw copy:** `raw/2026-11-29 sql-docs/postgres/*.sgml` and `raw/2026-11-29 sql-docs/drizzle/*.mdx`. They're safe to delete because the quotes below hold the key claims.

## Summary

SQL stores data in tables of typed columns. Keys and constraints (NOT NULL, CHECK, UNIQUE, PRIMARY KEY, FOREIGN KEY) let the database itself reject bad data, and joins, GROUP BY/HAVING, subqueries and WITH (CTEs) combine and summarise it.
Indexes are not in the SQL standard at all. Transactions group statements all-or-nothing, and the standard defines four isolation levels, which PostgreSQL implements as three. Online schema changes rely on PostgreSQL-specific tools: `NOT VALID` plus `VALIDATE CONSTRAINT`, `CREATE INDEX CONCURRENTLY`, and `lock_timeout`.
Drizzle mirrors all of this in TypeScript: `pgTable` with constraints and indexes, `defineRelations` for app-level relations, typed joins, `groupBy`/`having`, `$with`, `db.transaction`, and drizzle-kit for SQL migration files, which are forward-only.

## Key quotes

**Model and tables (PostgreSQL)**
- "Relation is essentially a mathematical term for table." (query, Concepts)
- "SQL does not make any guarantees about the order of the rows in a table." (ddl, Table Basics)
- "SQL does not assign unique identifiers to rows, so it is possible to have several completely identical rows in a table." (ddl, Table Basics)
- "Although the `text` type is not in the SQL standard, several other SQL database management systems have it as well." (datatype)
- "The data types `smallserial`, `serial` and `bigserial` are not true types, but merely a notational convenience for creating unique identifier columns" (datatype)
- "`timestamptz` is accepted as an abbreviation for `timestamp with time zone`; this is a PostgreSQL extension." (datatype)
- "The formal name of the SQL standard is ISO/IEC 9075 Database Language SQL. … the most recent update appearing in 2023." (features)

**Constraints**
- "If a user attempts to store data in a column that would violate a constraint, an error is raised. This applies even if the value came from the default value definition." (ddl, Constraints)
- "a check constraint is satisfied if the check expression evaluates to true or the null value." (ddl, Check Constraints)
- "PostgreSQL does not support `CHECK` constraints that reference table data other than the new or updated row being checked." (ddl, Check Constraints)
- "In most database designs the majority of columns should be marked not null." (ddl, Not-Null Constraints)
- "By default, two null values are not considered equal in this comparison." … "The default null treatment in unique constraints is implementation-defined according to the SQL standard" (ddl, Unique Constraints)
- "Adding a primary key will automatically create a unique B-tree index on the column or group of columns listed in the primary key, and will force the column(s) to be marked `NOT NULL`." (ddl, Primary Keys)
- "Relational database theory dictates that every table must have a primary key. This rule is not enforced by PostgreSQL, but it is usually best to follow it." (ddl, Primary Keys)
- "A table can have more than one foreign key constraint. This is used to implement many-to-many relationships between tables." (ddl, Foreign Keys)
- "The default `ON DELETE` action is `ON DELETE NO ACTION`" … "`RESTRICT` does not allow the check to be deferred until later in the transaction." (ddl, Foreign Keys)
- "Note that these do not excuse you from observing any constraints." (ddl, Foreign Keys, on `SET NULL`/`SET DEFAULT`)
- "the declaration of a foreign key constraint does not automatically create an index on the referencing columns." (ddl, Foreign Keys)
- "The `EXCLUDE` constraint type is a PostgreSQL extension." · "The ability to specify column lists in the foreign key actions `SET DEFAULT` and `SET NULL` is a PostgreSQL extension." (CREATE TABLE, Compatibility)

**Queries**
- "In the absence of parentheses, `JOIN` clauses nest left-to-right." (queries, Joined Tables)
- LEFT OUTER JOIN: "First, an inner join is performed. Then, for each row in T1 that does not satisfy the join condition with any row in T2, a joined row is added with null values in columns of T2." (queries)
- "`NATURAL` is considerably more risky since any schema changes to either relation that cause a new matching column name to be present will cause the join to combine that new column as well." (queries)
- "`WHERE` selects input rows before groups and aggregates are computed … whereas `HAVING` selects group rows after groups and aggregates are computed." (query, Aggregate Functions)
- "In general, if a table is grouped, columns that are not listed in `GROUP BY` cannot be referenced except in aggregate expressions." (queries, GROUP BY)
- "PostgreSQL recognizes functional dependency (allowing columns to be omitted from `GROUP BY`) only when a table's primary key is included in the `GROUP BY` list." (SELECT, Compatibility)
- "`FILTER` is much like `WHERE`, except that it removes rows only from the input of the particular aggregate function that it is attached to." (query)
- "if the left-hand expression yields null, or if there are no equal right-hand values and at least one right-hand row yields null, the result of the `NOT IN` construct will be null, not true." (func-subquery)
- "[`WITH`] can be thought of as defining temporary tables that exist just for one query." (queries, WITH)
- "The optional `RECURSIVE` modifier changes `WITH` from a mere syntactic convenience into a feature that accomplishes things not otherwise possible in standard SQL." (queries)
- "The `MATERIALIZED` and `NOT MATERIALIZED` options of `WITH` are extensions of the SQL standard." · "PostgreSQL allows `INSERT`, `UPDATE`, `DELETE`, and `MERGE` to be used as `WITH` queries. This is not found in the SQL standard." · "The clauses `LIMIT` and `OFFSET` are PostgreSQL-specific syntax, also used by MySQL. The SQL:2008 standard has introduced the clauses `OFFSET … FETCH {FIRST|NEXT} …`" (SELECT, Compatibility)
- "the `RETURNING` clause is a PostgreSQL extension, as is … the ability to specify an alternative action with `ON CONFLICT`." … "If you prefer a more SQL standard conforming statement than `ON CONFLICT`, see [`MERGE`]." (INSERT, Compatibility)

**Indexes**
- "`CREATE INDEX` is a PostgreSQL language extension. There are no provisions for indexes in the SQL standard." (CREATE INDEX, Compatibility)
- "A multicolumn B-tree index can be used with query conditions that involve any subset of the index's columns, but the index is most efficient when there are constraints on the leading (leftmost) columns." (indices, Multicolumn)
- "indexes that are seldom or never used in queries should be removed." (indices, Introduction)
- "A partial index is an index built over a subset of a table; the subset is defined by a conditional expression" (indices, Partial)
- "PostgreSQL supports building indexes without locking out writes. This method is invoked by specifying the `CONCURRENTLY` option" … "a regular `CREATE INDEX` command can be performed within a transaction block, but `CREATE INDEX CONCURRENTLY` cannot." (CREATE INDEX)

**Transactions and isolation**
- "The essential point of a transaction is that it bundles multiple steps into a single, all-or-nothing operation." (advanced, Transactions)
- "PostgreSQL actually treats every SQL statement as being executed within a transaction." (advanced)
- "`BEGIN` is a PostgreSQL language extension. It is equivalent to the SQL-standard command `START TRANSACTION`" (BEGIN, Compatibility)
- "The SQL standard defines four levels of transaction isolation." … "internally only three distinct isolation levels are implemented, i.e., PostgreSQL's Read Uncommitted mode behaves like Read Committed." (mvcc)
- "Read Committed is the default isolation level in PostgreSQL." · "`SERIALIZABLE` is the default transaction isolation level in the standard." (mvcc; SET TRANSACTION)
- "changes made to a sequence (and therefore the counter of a column declared using `serial`) are immediately visible to all other transactions and are not rolled back if the transaction that made the changes aborts." (mvcc)
- "Applications using this level must be prepared to retry transactions due to serialization failures." (mvcc, Repeatable Read)
- "it will always have the SQLSTATE code `40001` (`serialization_failure`)." … "It is important to retry the complete transaction, including all logic that decides which SQL to issue and/or which values to use." (mvcc, Serialization Failure Handling)

**Schema changes**
- "When a column is added with `ADD COLUMN` and a non-volatile `DEFAULT` is specified, the default value is evaluated at the time of the statement and the result stored in the table's metadata … making the `ALTER TABLE` very fast even on large tables." (ALTER TABLE, Notes)
- "The main purpose of the `NOT VALID` constraint option is to reduce the impact of adding a constraint on concurrent updates." … "validation acquires only a `SHARE UPDATE EXCLUSIVE` lock on the table being altered." (ALTER TABLE, Notes)
- "if a valid `CHECK` constraint exists (and is not dropped in the same command) which proves no `NULL` can exist, then the table scan is skipped." (ALTER TABLE, SET NOT NULL)
- `ACCESS EXCLUSIVE`: "Many forms of `ALTER INDEX` and `ALTER TABLE` also acquire a lock at this level." · "Only an `ACCESS EXCLUSIVE` lock blocks a `SELECT` (without `FOR UPDATE/SHARE`) statement." (mvcc, Table-Level Locks)
- `lock_timeout`: "Abort any statement that waits longer than the specified amount of time while attempting to acquire a lock" … "A value of zero (the default) disables the timeout." (config)

**Drizzle**
- "Normalization is the process of organizing data in your database to reduce redundancy (duplication) and improve data integrity (accuracy and consistency)." (relations-schema-declaration)
- "Many-to-many relationships are not directly implemented with foreign keys between the two main tables. Instead, you need a `junction` table" (relations-schema-declaration)
- "Foreign keys are a database level constraint … On the other hand, `relations` are a higher level abstraction … They do not affect the database schema in any way and do not create foreign keys implicitly." (relations)
- "For one-to-many relationships, create an index on the foreign key column in the table that represents the "many" side of the relationship" (relations)
- "Drizzle ORM joins syntax is a balance between the SQL-likeness and type safety." (joins)
- "Drizzle ORM supports `savepoints` with nested transactions API" (transactions)
- "`drizzle-kit migrate` lets you apply SQL migrations generated by `drizzle-kit generate`." … "It will store them in migrations log table named `__drizzle_migrations` in `drizzle` schema." (drizzle-kit-migrate)
- "Drizzle lets you generate empty migration files to write your own custom SQL migrations for DDL alternations currently not supported by Drizzle Kit or data seeding" (kit-custom-migrations)
- "`up` converts local files without changing the database. Each migration gets its own folder" (upgrade-v1)
- "RQBv1 has been removed. Use Relational Queries v2 with the new `defineRelations()` API" (v0-v1-changes)

## Notes created

[[_SQL|SQL]] (entry) · [[SQL Overview]] · [[SQL Tables and Keys]] · [[SQL Normalization]] · [[SQL Constraints]] · [[SQL Relationships]] · [[SQL Joins]] · [[SQL Aggregation]] · [[SQL Subqueries and CTEs]] · [[SQL Indexes]] · [[SQL Transactions and Isolation]] · [[SQL Migrations]]

## Not captured yet (still in the docs)

Window functions · views and materialized views · `MERGE` in depth · partitioning · row-level security · full-text search · `EXPLAIN` in depth · explicit locking in depth · temporal tables (new in 19) · `REPACK` (new in 19)
