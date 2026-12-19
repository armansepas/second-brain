---
type: howto
status: draft
sources: ["[[src 2026-12-16 sqlalchemy and alembic]]"]
created: 2026-12-16
updated: 2026-12-16
verified:
review_after: 2027-01-16
generated_by: "gpt-6.3-astra · medium · Codex (T3 Code)"
levels: [junior]
aliases: []
tags: [enriched, sqlalchemy]
---

# SQLAlchemy What Is New

> [!abstract] SQLAlchemy 2.1.10 is the first measured baseline on 2026-12-16. Recheck the release stream before upgrading.[^1]

## What changed

[2.1 migration notes](https://docs.sqlalchemy.org/en/21/changelog/migration_21.html) raise the Python floor to 3.11. For async use install `sqlalchemy[asyncio]` so greenlet is present. The December 4 package baseline pairs with Psycopg 3.3.10 and Alembic 1.20.1.[^1]

With autoflush enabled, 2.1 flushes pending state before Session executions including Core statements. Under 2.0 a Core statement could bypass ORM autoflush. A pending invalid Job can therefore fail at an earlier SELECT. Flush explicitly at the boundary you want to test and handle a failed transaction before further queries.

## History

- 2026-12-16 · First comparison point 2.1.10. Revisit [[SQLAlchemy Transactions and Flush]] and rerun [[FastAPI Local Lab]] against the next lockfile.

## Check yourself

> [!question]- Why install the asyncio extra?
> It requests the greenlet dependency needed for async operation.

> [!question]- What upgrade test catches a changed flush boundary?
> Stage an invalid row and execute a Core statement through the session. Observe when the error appears.

## Related

[[SQLAlchemy Transactions and Flush]] · [[_SQLAlchemy]]

[^1]: [[src 2026-12-16 sqlalchemy and alembic]] — linked release history and migration notes.

> [!lesson-nav] SQLAlchemy · 9 of 9
> [[SQLAlchemy Row Locks and Workers|← Previous]] · [[_SQLAlchemy|Topic map]] · [[_SQLAlchemy Interview|Next → SQLAlchemy Interview]]
