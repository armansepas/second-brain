---
type: source
status: draft
sources: []
created: 2026-12-20
updated: 2026-12-20
verified:
review_after: 2027-01-20
generated_by: "gpt-6.3-astra · medium · Codex (T3 Code)"
levels: [junior, mid, senior]
aliases: []
tags: [drizzle, enriched]
---

# src 2026-12-20 drizzle releases and lab

The SQL lab uses stable ORM and Kit with node-postgres.
The separate preview checks the new relation syntax against the same rows.
The observations below are local experiments, not general performance claims.

## Origin

Drizzle Team, [GitHub releases](https://github.com/drizzle-team/drizzle-orm/releases), [release feed](https://orm.drizzle.team/docs/latest-releases), [RC.6](https://orm.drizzle.team/docs/latest-releases/drizzle-orm-v1rc6) and [upgrade guide](https://orm.drizzle.team/docs/v0-v1-changes), fetched 2026-12-20. Checked package metadata and the installed type declarations, including pg-core/db.js and the Kit command help.

| Stream | Version and date | Evidence |
|---|---|---|
| Stable ORM | [0.45.4](https://github.com/drizzle-team/drizzle-orm/releases/tag/0.45.4) · 2026-10-08 | “Fixed `postgres-js` not using prepared queries on explicit `.prepare(name)`” |
| Stable Kit | [0.31.11](https://github.com/drizzle-team/drizzle-orm/releases/tag/drizzle-kit%400.31.11) · 2026-09-21 | “Warn about silent migration skips on drizzle-kit checks” |
| Preview | ORM and Kit 1.0.0-rc.6 · 2026-11-20 | “Breaking changes to codecs and migrations, PostgreSQL driver improvements, and updates to Drizzle Pulse.” |

Companion packages checked against [pg 8.23.1](https://www.npmjs.com/package/pg/v/8.23.1), [drizzle-seed 0.3.1](https://www.npmjs.com/package/drizzle-seed/v/0.3.1), [drizzle-zod 0.8.3](https://www.npmjs.com/package/drizzle-zod/v/0.8.3) and Zod 4.6.7. Database references are [PostgreSQL 19](https://www.postgresql.org/docs/19/release-19.html), [policies](https://www.postgresql.org/docs/19/ddl-rowsecurity.html), [isolation](https://www.postgresql.org/docs/19/transaction-iso.html), [pool API](https://node-postgres.com/apis/pool) and [pool sizing](https://node-postgres.com/guides/pool-sizing).

## Local evidence

> [!ai] Verified on 2026-12-20
> Node 24.11.1, TypeScript 7.1.2, PostgreSQL 19.0 on an isolated local cluster. Generated and applied a baseline, checked its history, exported DDL and migrated again. Stable SQL and both relational APIs returned Rust and Web on the initial fixture. The replica exercise uses a routing callback and a single server.
>
> The catalog returned `UNIQUE (team_id, title)`. Kit pull emitted `unique("one_title").on(table.title, table.teamId)`. A populated push asked “Do you want to truncate jobs table?” and stopped without a TTY. A separate empty database accepted push. These observations do not prove a general cause.
>
> In stable pg-core/db.js the select dispatcher calls `getReplica(replicas).select(...args)`. The upgrade guide says “Read replicas require explicit routing” for the new API.

## Used in

[[_Drizzle ORM]] · [[Drizzle What Is New]] and the verified examples throughout the course.
