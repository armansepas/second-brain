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

# src 2026-12-20 drizzle database objects

Enforce invariants and control access in PostgreSQL.
The linked pages document the API surface for this unit.
Use the stable package checkpoint for runnable code and the upgrade pages for preview behavior.

## Origin

Drizzle Team, [documentation](https://orm.drizzle.team/docs/overview), fetched 2026-12-20. Individual pages are undated unless marked. Stable ORM 0.45.4, Kit 0.31.11. Some live guides target 1.0.0-rc.6. See [[src 2026-12-20 drizzle releases and lab]].

## Key quotes and reading map

### Drizzle Constraints and Indexes

Used in [[Drizzle Constraints and Indexes]].

- [indexes-constraints](https://orm.drizzle.team/docs/indexes-constraints) — “SQL constraints are the rules enforced on table columns.”
- [guides_unique-case-insensitive-email](https://orm.drizzle.team/docs/guides/unique-case-insensitive-email) — “To implement a unique and case-insensitive `email` handling in PostgreSQL with Drizzle, you can create a unique index on the lowercased `email` column.”

### Drizzle Schemas and Sequences

Used in [[Drizzle Schemas and Sequences]].

- [schemas](https://orm.drizzle.team/docs/schemas) — “If you declare an entity within a schema, query builder will prepend schema names in queries:”
- [sequences](https://orm.drizzle.team/docs/sequences) — “Sequences in PostgreSQL are special single-row tables created to generate unique identifiers, often used for auto-incrementing primary key values.”

### Drizzle Views

Used in [[Drizzle Views]].

- [views](https://orm.drizzle.team/docs/views) — “You can declare views statements with an inline `query builder` syntax, with `standalone query builder` and with raw `sql` operators.”

### Drizzle Row Level Security

Used in [[Drizzle Row Level Security]].

- [rls](https://orm.drizzle.team/docs/rls) — “Drizzle supports a raw representation of Postgres policies and roles that can be used in any way you want.”
