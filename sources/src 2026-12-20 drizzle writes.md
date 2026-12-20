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

# src 2026-12-20 drizzle writes

Protect the last slot when multiple writers compete.
The linked pages document the API surface for this unit.
Use the stable package checkpoint for runnable code and the upgrade pages for preview behavior.

## Origin

Drizzle Team, [documentation](https://orm.drizzle.team/docs/overview), fetched 2026-12-20. Individual pages are undated unless marked. Stable ORM 0.45.4, Kit 0.31.11. Some live guides target 1.0.0-rc.6. See [[src 2026-12-20 drizzle releases and lab]].

## Key quotes and reading map

### Drizzle Inserts and Upserts

Used in [[Drizzle Inserts and Upserts]].

- [insert](https://orm.drizzle.team/docs/insert) — “Drizzle ORM provides you the most SQL-like way to insert rows into the database tables.”
- [guides_upsert](https://orm.drizzle.team/docs/guides/upsert) — “To upsert multiple rows in one query in PostgreSQL, Cockroach and SQLite you can use `sql operator` and `excluded` keyword.”

### Drizzle Updates and Deletes

Used in [[Drizzle Updates and Deletes]].

- [update](https://orm.drizzle.team/docs/update) — “The object that you pass to `update` should have keys that match column names in your database schema.”
- [delete](https://orm.drizzle.team/docs/delete) — “You can delete all rows in the table:”
- [guides_toggling-a-boolean-field](https://orm.drizzle.team/docs/guides/toggling-a-boolean-field) — “Please note that there is no boolean type in MySQL and SQLite.”

### Drizzle Transactions

Used in [[Drizzle Transactions]].

- [transactions](https://orm.drizzle.team/docs/transactions) — “SQL transaction is a grouping of one or more SQL statements that interact with a database.”
- [guides_decrementing-a-value](https://orm.drizzle.team/docs/guides/decrementing-a-value) — “Drizzle has simple and flexible API, which lets you easily create custom solutions.”
- [guides_incrementing-a-value](https://orm.drizzle.team/docs/guides/incrementing-a-value) — “Drizzle has simple and flexible API, which lets you easily create custom solutions.”

### Drizzle Bulk Writes

Used in [[Drizzle Bulk Writes]].

- [bulk-inserts-updates](https://orm.drizzle.team/docs/bulk-inserts-updates) — “They split the rows into chunks and, by default, run all chunks in one transaction.”
- [batch](https://orm.drizzle.team/docs/batch) — “Pass transaction options as the second argument.”
- [guides_update-many-with-different-value](https://orm.drizzle.team/docs/guides/update-many-with-different-value) — “To implement update many with different values for each row within 1 request you can use `sql` operator with `case` statement and `.update().set()` methods like this:”
