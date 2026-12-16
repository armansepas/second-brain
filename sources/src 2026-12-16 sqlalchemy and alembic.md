---
type: source
status: draft
sources: []
created: 2026-12-16
updated: 2026-12-16
verified:
review_after: 2027-01-16
generated_by: "gpt-6.3-astra · medium · Codex (T3 Code)"
levels: [junior, mid, senior]
aliases: []
tags: [enriched, sqlalchemy]
---

# sqlalchemy and alembic

## Origin

Official project documentation and package release metadata fetched 2026-12-16 in `raw/2026-12-16-python-stack/`. Dates are artifact uploads. Documentation maintained by each listed project and contributors.

| Docs | Maintainer | Release | PyPI date |
|---|---|---|---|
| [sqlalchemy](https://github.com/sqlalchemy/sqlalchemy/tree/rel_2_1_10/doc) | sqlalchemy | [2.1.10](https://pypi.org/project/sqlalchemy/2.1.10/) | 2026-12-04 |
| [alembic](https://github.com/sqlalchemy/alembic/tree/rel_1_20_1/docs) | sqlalchemy | [1.20.1](https://pypi.org/project/alembic/1.20.1/) | 2026-10-22 |
| [psycopg](https://github.com/psycopg/psycopg/tree/3.3.10/docs) | psycopg | [3.3.10](https://pypi.org/project/psycopg/3.3.10/) | 2026-12-08 |

## Summary

SQLAlchemy maps classes to rows and coordinates changes in a session. Psycopg connects to PostgreSQL. Alembic versions schema changes independently from the application process.

## Evidence and notes

- SQLAlchemy 2.1 migration guide — “Python version compatibility starts at version 3.11”.
- ORM asyncio extension — “A single instance of :class:`_asyncio.AsyncSession` is **not safe for use in multiple, concurrent tasks**.”
- Alembic autogenerate — “autogenerate is not intended to be perfect”.
- [[_SQLAlchemy]] connects the examples to [migration notes](https://docs.sqlalchemy.org/en/21/changelog/migration_21.html), [async ORM](https://docs.sqlalchemy.org/en/21/orm/extensions/asyncio.html) and [Alembic](https://alembic.sqlalchemy.org/en/latest/autogenerate.html).
- [PostgreSQL 17 SELECT](https://www.postgresql.org/docs/17/sql-select.html) — “Skipping locked rows provides an inconsistent view of the data”. [INSERT](https://www.postgresql.org/docs/17/sql-insert.html) covers conflict targeting and RETURNING. PostgreSQL Global Development Group, server 17.11 tested.
- Migration 2.1 — “regardless of whether an ORM statement or Core statement is being executed”. See [[SQLAlchemy What Is New]].
