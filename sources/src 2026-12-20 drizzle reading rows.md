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

# src 2026-12-20 drizzle reading rows

Select rows without losing empty teams or exposing unwanted columns.
The linked pages document the API surface for this unit.
Use the stable package checkpoint for runnable code and the upgrade pages for preview behavior.

## Origin

Drizzle Team, [documentation](https://orm.drizzle.team/docs/overview), fetched 2026-12-20. Individual pages are undated unless marked. Stable ORM 0.45.4, Kit 0.31.11. Some live guides target 1.0.0-rc.6. See [[src 2026-12-20 drizzle releases and lab]].

## Key quotes and reading map

### Drizzle Select and Projections

Used in [[Drizzle Select and Projections]].

- [select](https://orm.drizzle.team/docs/select) — “Notice that the result type is inferred automatically based on the table definition, including columns nullability.”
- [guides_include-or-exclude-columns](https://orm.drizzle.team/docs/guides/include-or-exclude-columns) — “Drizzle has flexible API for including or excluding columns in queries.”

### Drizzle Filters and Operators

Used in [[Drizzle Filters and Operators]].

- [operators](https://orm.drizzle.team/docs/operators) — “We natively support all dialect specific filter and conditional operators.”
- [guides_conditional-filters-in-query](https://orm.drizzle.team/docs/guides/conditional-filters-in-query) — “Drizzle has useful and flexible API, which lets you create your custom solutions.”

### Drizzle Joins and Aliases

Used in [[Drizzle Joins and Aliases]].

- [joins](https://orm.drizzle.team/docs/joins) — “Join clause in SQL is used to combine 2 or more tables, based on related columns between them.”
- [aliases](https://orm.drizzle.team/docs/aliases) — “Drizzle supports aliasing for tables, columns, subqueries and CTEs — mapping directly to the SQL `AS` keyword.”
- [guides_select-parent-rows-with-at-least-one-related-child-row](https://orm.drizzle.team/docs/guides/select-parent-rows-with-at-least-one-related-child-row) — “This guide demonstrates how to select parent rows with the condition of having at least one related child row.”
