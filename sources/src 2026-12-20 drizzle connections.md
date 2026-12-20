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

# src 2026-12-20 drizzle connections

Follow one request from a typed select to a pooled connection.
The linked pages document the API surface for this unit.
Use the stable package checkpoint for runnable code and the upgrade pages for preview behavior.

## Origin

Drizzle Team, [documentation](https://orm.drizzle.team/docs/overview), fetched 2026-12-20. Individual pages are undated unless marked. Stable ORM 0.45.4, Kit 0.31.11. Some live guides target 1.0.0-rc.6. See [[src 2026-12-20 drizzle releases and lab]].

## Key quotes and reading map

### Drizzle The ORM Mental Model

Used in [[Drizzle The ORM Mental Model]].

- [overview](https://orm.drizzle.team/docs/overview) — “First and foremost, Drizzle is a library and a collection of complementary opt-in tools.”
- [data-querying](https://orm.drizzle.team/docs/data-querying) — “Drizzle gives you a few ways for querying your database and it’s up to you to decide which one you’ll need in your next project.”

### Drizzle PostgreSQL Setup

Used in [[Drizzle PostgreSQL Setup]].

- [connect-overview](https://orm.drizzle.team/docs/connect-overview) — “Use these PostgreSQL drivers and providers with Drizzle ORM.”
- [get-started-postgresql](https://orm.drizzle.team/docs/get-started-postgresql) — “Drizzle has its own PostgreSQL driver, Drizzle Postgres.”
- [get-started_postgresql-new](https://orm.drizzle.team/docs/get-started/postgresql-new) — “You can directly apply changes to your database using the `drizzle-kit push` command.”
- [get-started_postgresql-existing](https://orm.drizzle.team/docs/get-started/postgresql-existing) — “Drizzle Kit provides a CLI command to introspect your database and generate a schema file with migrations.”

### Drizzle Connection Lifecycle

Used in [[Drizzle Connection Lifecycle]].

- [perf-serverless](https://orm.drizzle.team/docs/perf-serverless) — “On the other, hand `edge functions` tend to clean up straight after they’re invoked which leads to little to no performance benefits.”
- [connect-neon](https://orm.drizzle.team/docs/connect-neon) — “Drizzle Postgres, the driver that ships inside `drizzle-orm`, connects to Neon in three ways.”
- [connect-supabase](https://orm.drizzle.team/docs/connect-supabase) — “Connect to your database using the Connection Pooler for **serverless environments**, and the Direct Connection for **long-running servers**.”
