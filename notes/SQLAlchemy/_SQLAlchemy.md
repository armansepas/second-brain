---
type: map
status: draft
sources: ["[[src 2026-12-16 sqlalchemy and alembic]]", "[[src 2026-12-16 fastapi and pydantic]]"]
created: 2026-12-16
updated: 2026-12-16
verified:
review_after: 2027-06-16
generated_by: "gpt-6.3-astra · medium · Codex (T3 Code)"
levels: [junior, mid, senior]
aliases: ["SQLAlchemy"]
tags: [enriched, sqlalchemy]
---

# SQLAlchemy

> [!abstract] Use [[_SQL]] and [[_PostgreSQL]] for relational foundations. Follow [[FastAPI Local Lab]] for the exact configuration, then run explorer.py and inspect the migration.

## The journey

```mermaid
flowchart LR
  A["SQLAlchemy Mapping Tables"] --> B["SQLAlchemy Engines and Sessions"] --> C["SQLAlchemy Queries and Aggregation"] --> D["SQLAlchemy Conflict Handling"] --> E["SQLAlchemy Row Locks and Workers"]
  class A,B,C,D,E internal-link
```
*Select a milestone, then use the table for the intermediate steps.*

## Reading order

| Step | Lesson | Problem |
|---|---|---|
| 1 | [[SQLAlchemy Mapping Tables]] | A job has many applications |
| 2 | [[SQLAlchemy Alembic Migrations]] | A new developer has empty PostgreSQL storage |
| 3 | [[SQLAlchemy Engines and Sessions]] | A request needs a database connection, but opening a new pool per request wastes resources |
| 4 | [[SQLAlchemy Transactions and Flush]] | The response needs the new job ID |
| 5 | [[SQLAlchemy Queries and Aggregation]] | The review screen needs counts including vacancies with no applicants |
| 6 | [[SQLAlchemy Relationship Loading]] | An editor opens twenty jobs |
| 7 | [[SQLAlchemy Conflict Handling]] | Two requests submit the same application at once |
| 8 | [[SQLAlchemy Row Locks and Workers]] | Two workers should take different pending events |

## Practice

| Kind | Note | Trains |
|---|---|---|
| Interview | [[_SQLAlchemy Interview\|SQLAlchemy interview bank]] | 24 questions, easy → expert |

Start with [[SQLAlchemy Interview - Mapping and Transactions#Easy|the opening questions]]. After the exercises try [[SQLAlchemy Interview - Queries and Concurrency#Medium|a debugging round]]. Finish with [[SQLAlchemy Interview - Queries and Concurrency#Expert|the design review]].

Predict which writes survive a failure and prove that a concurrent duplicate creates one application and one pending event.

## Coverage

2026-12-16 · 2.1.10, Psycopg 3.3.10 and Alembic 1.20.1 · [[SQLAlchemy What Is New]]. Scope is the Job Board application path. Source versions and evidence are in [[src 2026-12-16 sqlalchemy and alembic]] and [[src 2026-12-16 fastapi and pydantic]].

> [!lesson-nav] SQLAlchemy
> [[Pydantic Interview - Validation and Settings|← Previous]] · [[index|All topics]] · [[SQLAlchemy Mapping Tables|Next → Mapping Tables]]
