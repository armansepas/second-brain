---
type: source
status: draft
sources: []
created: 2026-12-20
updated: 2026-12-20
verified:
review_after: 2027-06-20
generated_by: "gpt-6.3-astra · medium · Codex (T3 Code)"
levels: [junior, mid, senior]
aliases: []
tags: [drizzle, enriched]
---

# src 2026-12-20 drizzle schema types

Trace TypeScript fields through SQL columns and driver conversion.
The linked pages document the API surface for this unit.
Use the stable package checkpoint for runnable code and the upgrade pages for preview behavior.

## Origin

Drizzle Team, [documentation](https://orm.drizzle.team/docs/overview), fetched 2026-12-20. Individual pages are undated unless marked. Stable ORM 0.45.4, Kit 0.31.11. Some live guides target 1.0.0-rc.6. See [[src 2026-12-20 drizzle releases and lab]].

## Key quotes and reading map

### Drizzle Schema Declarations

Used in [[Drizzle Schema Declarations]].

- [sql-schema-declaration](https://orm.drizzle.team/docs/sql-schema-declaration) — “Drizzle lets you define a schema in TypeScript with various models and properties supported by the underlying database.”
- [goodies](https://orm.drizzle.team/docs/goodies) — “Use Drizzle’s type helpers to infer `select` and `insert` models from a PostgreSQL table schema.”

### Drizzle PostgreSQL Column Types

Used in [[Drizzle PostgreSQL Column Types]].

- [column-types](https://orm.drizzle.team/docs/column-types) — “If you’re expecting values above 2^31 but below 2^53, you can utilise `mode: 'number'` and deal with javascript number as opposed to bigint.”
- [guides_empty-array-default-value](https://orm.drizzle.team/docs/guides/empty-array-default-value) — “To set an empty array as a default value in PostgreSQL, you can use `sql` operator with `'{}'` or `ARRAY[]` syntax:”
- [guides_point-datatype-psql](https://orm.drizzle.team/docs/guides/point-datatype-psql) — “PostgreSQL has a special datatype to store geometric data called `point`.”
- [extensions](https://orm.drizzle.team/docs/extensions) — “Store your vectors with the rest of your data.”

### Drizzle Defaults and Generated Columns

Used in [[Drizzle Defaults and Generated Columns]].

- [generated-columns](https://orm.drizzle.team/docs/generated-columns) — “Stored (or persistent) Generated Columns: These columns are computed when a row is inserted or updated and their values are stored in the database.”
- [guides_timestamp-default-value](https://orm.drizzle.team/docs/guides/timestamp-default-value) — “The `mode` option defines how values are handled in the application.”
- [guides_full-text-search-with-generated-columns](https://orm.drizzle.team/docs/guides/full-text-search-with-generated-columns) — “This guide demonstrates how to implement full-text search in PostgreSQL with Drizzle and generated columns.”

### Drizzle Custom Types

Used in [[Drizzle Custom Types]].

- [custom-types](https://orm.drizzle.team/docs/custom-types) — “PostgreSQL exposes `customType` from `drizzle-orm/pg-core`.”
- [codecs](https://orm.drizzle.team/docs/codecs) — “Codecs are a driver-aware transform layer that sits between your JavaScript values and the database.”
