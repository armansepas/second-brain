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

# src 2026-12-20 drizzle release operations

Reconcile migration histories and inspect deployments.
The linked pages document the API surface for this unit.
Use the stable package checkpoint for runnable code and the upgrade pages for preview behavior.

## Origin

Drizzle Team, [documentation](https://orm.drizzle.team/docs/overview), fetched 2026-12-20. Individual pages are undated unless marked. Stable ORM 0.45.4, Kit 0.31.11. Some live guides target 1.0.0-rc.6. See [[src 2026-12-20 drizzle releases and lab]].

## Key quotes and reading map

### Drizzle Team Migrations

Used in [[Drizzle Team Migrations]].

- [kit-migrations-for-teams](https://orm.drizzle.team/docs/kit-migrations-for-teams) — “Drizzle migrations for teams”
- [kit-custom-migrations](https://orm.drizzle.team/docs/kit-custom-migrations) — “Migrations with Drizzle Kit”
- [drizzle-kit-up](https://orm.drizzle.team/docs/drizzle-kit-up) — “It’s required whenever we introduce breaking changes to the json snapshots of the schema and upgrade the internal version.”

### Drizzle Studio and Schema Checks

Used in [[Drizzle Studio and Schema Checks]].

- [drizzle-kit-studio](https://orm.drizzle.team/docs/drizzle-kit-studio) — “Our hosted version Drizzle Studio is meant to be used for local development and not meant to be used on remote (VPS, etc).”
- [drizzle-kit-check](https://orm.drizzle.team/docs/drizzle-kit-check) — “In case you need `check` command to skip commutativity checks and bypass it, you can use `--ignore-conflicts`.”
- [drizzle-kit-export](https://orm.drizzle.team/docs/drizzle-kit-export) — “We will also place drizzle config file in the `configs` folder.”
