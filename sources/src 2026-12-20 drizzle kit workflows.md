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

# src 2026-12-20 drizzle kit workflows

Choose between versioned SQL and live schema synchronization.
The linked pages document the API surface for this unit.
Use the stable package checkpoint for runnable code and the upgrade pages for preview behavior.

## Origin

Drizzle Team, [documentation](https://orm.drizzle.team/docs/overview), fetched 2026-12-20. Individual pages are undated unless marked. Stable ORM 0.45.4, Kit 0.31.11. Some live guides target 1.0.0-rc.6. See [[src 2026-12-20 drizzle releases and lab]].

## Key quotes and reading map

### Drizzle Kit Configuration

Used in [[Drizzle Kit Configuration]].

- [drizzle-config-file](https://orm.drizzle.team/docs/drizzle-config-file) — “Drizzle Kit lets you declare configuration options in `TypeScript` or `JavaScript` configuration files.”
- [kit-overview](https://orm.drizzle.team/docs/kit-overview) — “It’s required to at least provide SQL `dialect` and `schema` path for Drizzle Kit to know how to generate migrations.”

### Drizzle Kit Generate and Migrate

Used in [[Drizzle Kit Generate and Migrate]].

- [migrations](https://orm.drizzle.team/docs/migrations) — “**Database first** is when your database schema is a source of truth.”
- [drizzle-kit-generate](https://orm.drizzle.team/docs/drizzle-kit-generate) — “`drizzle-kit generate` lets you generate SQL migrations based on your Drizzle schema upon declaration or on subsequent schema changes.”
- [drizzle-kit-migrate](https://orm.drizzle.team/docs/drizzle-kit-migrate) — “Upon running migrations Drizzle Kit will persist records about successfully applied migrations in your database.”

### Drizzle Kit Push and Pull

Used in [[Drizzle Kit Push and Pull]].

- [drizzle-kit-push](https://orm.drizzle.team/docs/drizzle-kit-push) — “You can configure list of tables, schemas and extensions via `tablesFilter`, `schemaFilter` and `extensionFilters` options.”
- [drizzle-kit-pull](https://orm.drizzle.team/docs/drizzle-kit-pull) — “It is a great approach if you need to manage database schema outside of your TypeScript project or you’re using database, which is managed by somebody else.”
