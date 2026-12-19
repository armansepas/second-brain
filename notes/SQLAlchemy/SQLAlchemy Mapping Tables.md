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

# SQLAlchemy Mapping Tables

> [!abstract] A job has many applications. Describe the database structure once so Python and the migration tool can inspect it.[^1]

## The pattern

An ORM maps classes to tables and instances to rows. A DeclarativeBase supplies shared metadata. Mapped describes attribute types, mapped_column customizes a stored column and relationship describes navigation between objects.[^1]

```mermaid
flowchart LR
  A["Job"] --> B["Many applications"] --> C["One event per application"]
```
*The database references run from child to parent. The diagram reads from parent to children.*[^1]

## In the Job Board

In `app/models.py`

```python
class Base(DeclarativeBase):
    pass


class Job(Base):
    __tablename__ = "job"
    __table_args__ = (Index("ix_job_org_id", "org", "id"),)
    id: Mapped[int] = mapped_column(primary_key=True)
    org: Mapped[int]
    title: Mapped[str] = mapped_column(String(100))
    description: Mapped[str | None]
    applications: Mapped[list[Application]] = relationship(lazy="raise")

```

> [!example]- `app/models.py` · complete file
> ```python
> from sqlalchemy import ForeignKey, Index, String, UniqueConstraint
> from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column, relationship
>
>
> class Base(DeclarativeBase):
>     pass
>
>
> class Job(Base):
>     __tablename__ = "job"
>     __table_args__ = (Index("ix_job_org_id", "org", "id"),)
>     id: Mapped[int] = mapped_column(primary_key=True)
>     org: Mapped[int]
>     title: Mapped[str] = mapped_column(String(100))
>     description: Mapped[str | None]
>     applications: Mapped[list[Application]] = relationship(lazy="raise")
>
>
> class Application(Base):
>     __tablename__ = "application"
>     __table_args__ = (UniqueConstraint("job_id", "person", name="uq_job_person"),)
>     id: Mapped[int] = mapped_column(primary_key=True)
>     job_id: Mapped[int] = mapped_column(ForeignKey("job.id"))
>     person: Mapped[int]
>
>
> class Event(Base):
>     __tablename__ = "event"
>     id: Mapped[int] = mapped_column(primary_key=True)
>     application_id: Mapped[int] = mapped_column(
>         ForeignKey("application.id"), unique=True
>     )
>     delivered: Mapped[bool] = mapped_column(default=False)
> ```

Job.id is a primary key. A nullable description becomes a nullable column. Application.job_id references job.id and the pair job_id and person must be unique. Event.application_id is unique, so the lab allows one event per application.[^1]

## Try a change #level/mid

Open the generated revision and locate each constraint. Add a second event type on paper. One event per application is now too narrow. A compound identity could distinguish application and kind.

## Design review #level/senior

> [!ai] Application decision
> A Python relationship alone cannot enforce integrity for another database client. Put required invariants in the schema. The sample title length has a database limit while whitespace validation is confined to Pydantic.

> [!ai] Verified · 2026-12-16
> The linked [[FastAPI Local Lab]] ran on Python 3.15.3, FastAPI 0.168.1, Pydantic 2.14.4 and SQLAlchemy 2.1.10. The changes proposed above are exercises.

## Check yourself

> [!question]- Where does the foreign key live?
> On Application.job_id, the referencing side.

> [!question]- Does creating a class change the live database?
> No. Metadata describes the target. Apply a migration to change storage.

## Related

[[SQLAlchemy Alembic Migrations]] · [[_SQL]] · [[FastAPI Local Lab]] · [[_SQLAlchemy]]

[^1]: [[src 2026-12-16 sqlalchemy and alembic]] · [[src 2026-12-16 fastapi and pydantic]] — declarative tables, basic relationships and metadata.

> [!lesson-nav] SQLAlchemy · 1 of 9
> [[_SQLAlchemy|← Previous]] · [[_SQLAlchemy|Topic map]] · [[SQLAlchemy Alembic Migrations|Next → Alembic Migrations]]
