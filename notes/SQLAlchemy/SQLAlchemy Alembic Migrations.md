---
type: howto
status: draft
sources: ["[[src 2026-12-16 sqlalchemy and alembic]]", "[[src 2026-12-16 fastapi and pydantic]]"]
created: 2026-12-16
updated: 2026-12-16
verified:
review_after: 2027-06-16
generated_by: "gpt-6.3-astra · medium · Codex (T3 Code)"
levels: [junior, mid, senior]
aliases: []
tags: [enriched, sqlalchemy]
---

# SQLAlchemy Alembic Migrations

> [!abstract] A new developer has empty PostgreSQL storage. Reconstruct the schema from ordered revisions and detect drift.[^1]

## The pattern

Alembic tracks the applied revision in the database. Autogeneration compares database inspection with target_metadata and writes candidate operations. Review both upgrade and downgrade before applying them.[^1]

```mermaid
flowchart TB
  A["Metadata and live schema"] --> B["Candidate revision"] --> C["Review"] --> D["Upgrade"] --> E["Drift check"]
```
*The application runs against an applied revision.*[^1]

## In the Job Board

```sh
uv run alembic current
uv run alembic upgrade head
uv run alembic check
```

The lab ships its first revision. In a new project run `uv run alembic init migrations` once, import Base from app.models in migrations/env.py and set target_metadata to Base.metadata. The lab reads BOARD_DATABASE_URL from the environment and doubles percent signs for ConfigParser. Psycopg supports the synchronous migration engine and the API’s async engine.[^1]

## Try a change #level/mid

In a disposable checkout add a nullable location column, run `uv run alembic revision --autogenerate -m add_location`, read the diff, upgrade and repeat check. A clean check says no new operations were detected. It cannot validate a data backfill.

## Design review #level/senior

> [!ai] Application decision
> A rename may appear as drop plus add. Replace destructive guesses with a reviewed rename, or expand with a new nullable column, dual-write, backfill, switch readers and remove the old column in a later release. Test upgrades on populated copies.

> [!ai] Verified · 2026-12-16
> The linked [[FastAPI Local Lab]] ran on Python 3.15.3, FastAPI 0.168.1, Pydantic 2.14.4 and SQLAlchemy 2.1.10. The changes proposed above are exercises.

## Check yourself

> [!question]- Why avoid generating a revision on every startup?
> Parallel instances can race and the change would skip human review.

> [!question]- Does a downgrade restore deleted rows?
> Recreating a column cannot recover discarded values. Plan recovery separately.

## Related

[[SQLAlchemy Mapping Tables]] · [[FastAPI Deployment and Rollouts]] · [[FastAPI Local Lab]] · [[_SQLAlchemy]]

[^1]: [[src 2026-12-16 sqlalchemy and alembic]] · [[src 2026-12-16 fastapi and pydantic]] — Alembic tutorial, autogenerate limitations and check.

> [!lesson-nav] SQLAlchemy · 2 of 9
> [[SQLAlchemy Mapping Tables|← Previous]] · [[_SQLAlchemy|Topic map]] · [[SQLAlchemy Engines and Sessions|Next → Engines and Sessions]]
