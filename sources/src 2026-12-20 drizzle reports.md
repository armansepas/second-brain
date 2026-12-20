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

# src 2026-12-20 drizzle reports

Count child rows and combine sets without changing their meaning.
The linked pages document the API surface for this unit.
Use the stable package checkpoint for runnable code and the upgrade pages for preview behavior.

## Origin

Drizzle Team, [documentation](https://orm.drizzle.team/docs/overview), fetched 2026-12-20. Individual pages are undated unless marked. Stable ORM 0.45.4, Kit 0.31.11. Some live guides target 1.0.0-rc.6. See [[src 2026-12-20 drizzle releases and lab]].

## Key quotes and reading map

### Drizzle Grouping and Aggregates

Used in [[Drizzle Grouping and Aggregates]].

- [select](https://orm.drizzle.team/docs/select) — “Notice that the result type is inferred automatically based on the table definition, including columns nullability.”
- [guides_count-rows](https://orm.drizzle.team/docs/guides/count-rows) — “Use `await db.$count(products)` for a standalone total.”

### Drizzle Subqueries and Set Operations

Used in [[Drizzle Subqueries and Set Operations]].

- [select](https://orm.drizzle.team/docs/select) — “Notice that the result type is inferred automatically based on the table definition, including columns nullability.”
- [set-operations](https://orm.drizzle.team/docs/set-operations) — “SQL set operations combine the results of multiple query blocks into a single result.”
