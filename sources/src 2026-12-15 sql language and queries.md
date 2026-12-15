---
type: source
status: draft
sources: []
created: 2026-12-15
updated: 2026-12-15
verified:
review_after: 2027-06-15
generated_by: "gpt-6.3-astra · medium · Codex (T3 Code)"
levels: [junior, mid, senior]
aliases: []
tags: [sql, enriched, source]
---

# SQL · PostgreSQL 19.0

> [!abstract] SQL query semantics, constraints and writes for the Job Board. The baseline in [[src 2026-11-29 sql docs]] already used 19.0. No intervening stable release found on 2026-12-15.

The PostgreSQL Global Development Group · [19.0 manual](https://www.postgresql.org/docs/19/) · [released 2026-11-19](https://www.postgresql.org/docs/19/release-19.html) · fetched 2026-12-15 from the [release archive](https://ftp.postgresql.org/pub/source/v19.0/postgresql-19.0.tar.bz2). SHA-256 verified against the published checksum.

Local snapshot in `raw/2026-12-15 postgresql-enrich/postgresql-19.0/doc/src/sgml/`. These excerpts retain wording with markup and whitespace normalized. Each heading names the manual chapter and SGML file. SQL examples target PostgreSQL’s implementation.

## Version boundary

[Release 18](https://www.postgresql.org/docs/18/release-18.html) · “This is specified by WITHOUT OVERLAPS for PRIMARY KEY and UNIQUE, and by PERIOD for foreign keys, all applied to the last specified column.”

[Release 19](https://www.postgresql.org/docs/19/release-19.html) · “Add documentation section about temporal tables”

## [queries.sgml](https://www.postgresql.org/docs/19/queries.html)

> A LATERAL item can appear at the top level in the FROM list, or within a JOIN tree. In the latter case it can also refer to any items that are …

> References to the grouping columns or expressions are replaced by null values in result rows for grouping sets in which those columns do not appear. To distinguish which grouping a particular output row resulted from, see .

> There is built-in syntax to simplify cycle detection. The above query can also be written like this: WITH RECURSIVE search_graph(id, link, data, depth) AS ( SELECT g.id, …

> … in the result of query2. (This is sometimes called the difference between two queries.) Again, duplicates are eliminated unless EXCEPT ALL is used.

> … ORDER BY clause that constrains the result rows into a unique order. Otherwise you will get an unpredictable subset of the query's rows. You might be asking for the tenth through twentieth rows, but tenth through twentieth in what ordering? …

> OFFSET says to skip that many rows before beginning to return rows. OFFSET 0 is the same as omitting the OFFSET clause, as is OFFSET with a …

## [ddl.sgml](https://www.postgresql.org/docs/19/ddl.html)

> Primary keys can span more than one column; the syntax is similar to unique constraints: CREATE TABLE example ( a integer, b integer, c integer, …

> … row need not satisfy the foreign key constraint if any of its referencing columns are null. If MATCH FULL is added to the foreign key declaration, a referencing row escapes satisfying the constraint only if all its referencing columns …

> You can assign your own name for a unique constraint, in the usual way: CREATE TABLE products ( product_no integer CONSTRAINT must_be_different UNIQUE, name text, price numeric …

## [set_constraints.sgml](https://www.postgresql.org/docs/19/sql-set-constraints.html)

> … CONSTRAINTS changes the mode of a constraint from DEFERRED to IMMEDIATE, the new mode takes effect retroactively: any outstanding data modifications that would have been checked at the end of the transaction are instead checked during the …

## [func-aggregate.sgml](https://www.postgresql.org/docs/19/functions-aggregate.html)

> Collects all the input values, including nulls, into an array.

> Computes the number of input rows in which the input value is not null.

> It should be noted that except for count, these functions return a null value when no rows are selected. In particular, sum of no rows returns null, not zero as one …

## [func-comparison.sgml](https://www.postgresql.org/docs/19/functions-comparison.html)

> … not write expression = NULL because NULL is not equal to NULL. (The null value represents an unknown value, and it is not known whether two unknown values are equal.)

> NULL IS NOT DISTINCT FROM NULL t (rather than NULL)

## [func-conditional.sgml](https://www.postgresql.org/docs/19/functions-conditional.html)

> Although COALESCE, GREATEST, and LEAST are syntactically similar to functions, they are not ordinary functions, and thus cannot be used with explicit …

> The NULLIF function returns a null value if value1 equals value2; otherwise it returns value1. This can be used to perform the inverse operation of the COALESCE example given above: SELECT NULLIF(value, …

## [func-window.sgml](https://www.postgresql.org/docs/19/functions-window.html)

> Returns the cumulative distribution, that is (number of partition rows preceding or peers with current row) / (total partition rows). The value thus ranges from 1/N to 1.

> … over the rows within the current row's window frame. An aggregate used with ORDER BY and the default window frame definition produces a running sum type of behavior, which may or may not be what's wanted. To obtain aggregation over …

> The null treatment option must be one of: RESPECT NULLS IGNORE NULLS If unspecified, the default is RESPECT NULLS which includes NULL values in any result calculation. IGNORE NULLS ignores NULL values. …

## [select.sgml](https://www.postgresql.org/docs/19/sql-select.html)

> … unpredictable results if the ORDER BY ordering does not order the rows uniquely. The RANGE and GROUPS modes are designed to ensure that rows that are peers in the ORDER BY ordering are treated alike: all rows of a given peer group will …

> … from the frame. EXCLUDE GROUP excludes the current row and its ordering peers from the frame. EXCLUDE TIES excludes any peers of the current row from the frame, but not the current row itself. EXCLUDE NO OTHERS simply specifies explicitly …

> … supports. It is: OFFSET start { ROW | ROWS } FETCH { FIRST | NEXT } [ count ] { ROW | ROWS } { ONLY | WITH TIES } In this syntax, the start or count value is required by the standard to be a literal constant, a parameter, or a variable name; …

## [update.sgml](https://www.postgresql.org/docs/19/sql-update.html)

> … operation for the target table. When using FROM you should ensure that the join produces at most one output row for each row to be modified. In other words, a target row shouldn't join to more than one row from the other table(s). If it …

> … executed. If it yields one row, its column values are assigned to the target columns; if it yields no rows, NULL values are assigned to the target columns. The sub-query can refer to old values of the current row of the table being updated.

## [delete.sgml](https://www.postgresql.org/docs/19/sql-delete.html)

> This command conforms to the SQL standard, except that the USING and RETURNING clauses are PostgreSQL extensions, as is the ability to use WITH with DELETE.

## [merge.sgml](https://www.postgresql.org/docs/19/sql-merge.html)

> If the WHEN clause specifies WHEN MATCHED and the candidate change row matches a row in the data_source to a row in the target table, the WHEN clause is executed if the condition is absent …

> … INSERT, this will cause a uniqueness violation, while a repeated UPDATE or DELETE will cause a cardinality violation; the latter behavior is required by the SQL standard. This differs from historical PostgreSQL behavior of joins in UPDATE …

## [insert.sgml](https://www.postgresql.org/docs/19/sql-insert.html)

> Note that exclusion constraints are not supported as arbiters with ON CONFLICT DO SELECT/UPDATE. In all cases, only NOT DEFERRABLE constraints and unique indexes are supported as arbiters.

> ON CONFLICT DO SELECT similarly allows an atomic INSERT or SELECT outcome. This is also known as idempotent insert or get or create. For ON CONFLICT DO SELECT, a RETURNING clause must …

## [create_view.sgml](https://www.postgresql.org/docs/19/sql-createview.html)

> New rows are checked against the conditions of the view and all underlying base views. If the CHECK OPTION is specified, and neither LOCAL nor CASCADED is specified, then CASCADED is assumed.

> If the view is automatically updatable the system will convert any INSERT, UPDATE, DELETE, or MERGE statement on the view into the corresponding statement …

## [refresh_materialized_view.sgml](https://www.postgresql.org/docs/19/sql-refreshmaterializedview.html)

> This option is only allowed if there is at least one UNIQUE index on the materialized view which uses only column names and includes all rows; that is, it must not be an expression index or include …

## [func-sequence.sgml](https://www.postgresql.org/docs/19/functions-sequence.html)

> … follow the ON CONFLICT rule instead. Thus, PostgreSQL sequence objects cannot be used to obtain gapless sequences.

## [func-datetime.sgml](https://www.postgresql.org/docs/19/functions-datetime.html)

> … the special literal value now to specify the current date and time (again, interpreted as the transaction start time). Thus, the following three all return the same result: SELECT CURRENT_TIMESTAMP; SELECT now(); SELECT TIMESTAMP 'now'; …

## [func-math.sgml](https://www.postgresql.org/docs/19/functions-math.html)

> Division (for integral types, division truncates the result towards zero)

## [release-19.sgml](https://www.postgresql.org/docs/19/release-19.html)

> Allow window functions to ignore NULLs with the IGNORE NULLS/RESPECT NULLS clause (Oliver Ford, Tatsuo Ishii)

> Add support for INSERT ... ON CONFLICT DO SELECT ... RETURNING (Andreas Karlsson, Marko Tiikkaja, Viktor Holmberg)

> Add documentation section about temporal tables (Paul A. Jungwirth)

## Empty JSON input

[PostgreSQL 19 release notes](https://www.postgresql.org/docs/19/release-19.html) · “Change a json_array() call which returns no rows to return an empty JSON array” · “This previously returned NULL.”
