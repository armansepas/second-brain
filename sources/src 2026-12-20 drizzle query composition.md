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

# src 2026-12-20 drizzle query composition

Build filters, reusable statements and deterministic pages.
The linked pages document the API surface for this unit.
Use the stable package checkpoint for runnable code and the upgrade pages for preview behavior.

## Origin

Drizzle Team, [documentation](https://orm.drizzle.team/docs/overview), fetched 2026-12-20. Individual pages are undated unless marked. Stable ORM 0.45.4, Kit 0.31.11. Some live guides target 1.0.0-rc.6. See [[src 2026-12-20 drizzle releases and lab]].

## Key quotes and reading map

### Drizzle SQL Templates

Used in [[Drizzle SQL Templates]].

- [sql](https://orm.drizzle.team/docs/sql) — “When working with an ORM library, there may be cases where you find it challenging to write a specific query using the provided ORM syntax.”

### Drizzle Dynamic Queries

Used in [[Drizzle Dynamic Queries]].

- [dynamic-query-building](https://orm.drizzle.team/docs/dynamic-query-building) — “By default, as all the query builders in Drizzle try to conform to SQL as much as possible, you can only invoke most of the methods once.”
- [guides_conditional-filters-in-query](https://orm.drizzle.team/docs/guides/conditional-filters-in-query) — “Drizzle has useful and flexible API, which lets you create your custom solutions.”

### Drizzle Prepared Queries

Used in [[Drizzle Prepared Queries]].

- [perf-queries](https://orm.drizzle.team/docs/perf-queries) — “It has extreme performance benefits on large SQL queries.”

### Drizzle Pagination

Used in [[Drizzle Pagination]].

- [guides_cursor-based-pagination](https://orm.drizzle.team/docs/guides/cursor-based-pagination) — “The main idea of this pagination is to use cursor as a pointer to a specific row in a dataset, indicating the end of the previous page.”
- [guides_limit-offset-pagination](https://orm.drizzle.team/docs/guides/limit-offset-pagination) — “Limit is the number of rows to return `(page size)` and offset is the number of rows to skip `((page number - 1) * page size)`.”
