---
type: howto
status: draft
sources: ["[[src 2026-12-16 fastapi and pydantic]]", "[[src 2026-12-16 sqlalchemy and alembic]]", "[[src 2026-12-16 python libraries]]"]
created: 2026-12-16
updated: 2026-12-16
verified:
review_after: 2027-06-16
generated_by: "gpt-6.3-astra · medium · Codex (T3 Code)"
levels: [junior, mid, senior]
aliases: []
tags: [enriched, fastapi]
---

# FastAPI Create and Response Models

> [!abstract] Persist an editor’s job and expose only the fields a client needs. Keep ownership out of both the writable input and public response.[^1]

## The pattern

A request model validates the input. A response annotation describes the public shape for serialization, validation and OpenAPI. The operation decorator selects the success status.[^1]

## In the Job Board

In `app/routes.py`

```python
@router.post("", status_code=201)
async def create(data: CreateJob, user: User, db: DB) -> PublicJob:
    require(user, "editor")
    async with db.begin():
        job = Job(org=user[0], **data.model_dump())
        db.add(job)
        await db.flush()  # obtain the generated key
        result = PublicJob.model_validate(job)
    return result
```

The handler combines a trusted organization with validated fields, flushes for the generated ID and maps the row to PublicJob. test_workflow checks exact equality, including the absence of org and the trimmed title. The response status is 201.[^1]

## Try a change #level/mid

Add a private database attribute to an experimental branch. Keep PublicJob unchanged and assert the response keys. Try omitting a required output field. A response validation failure is a server contract defect.

## Design review #level/senior

> [!ai] Application decision
> Returning a custom Response directly bypasses normal model processing. Use it only when the handler deliberately owns content, headers and serialization. Ensure private attributes never reach the bytes sent.

> [!ai] Verified · 2026-12-16
> The linked [[FastAPI Local Lab]] ran on Python 3.15.3, FastAPI 0.168.1, Pydantic 2.14.4 and SQLAlchemy 2.1.10. The changes proposed above are exercises.

## Check yourself

> [!question]- Why is the input model missing an ID?
> The database assigns it.

> [!question]- Does filtering the output authorize reads?
> No. The row must be selected under an authorized scope first.

## Related

[[Pydantic Partial Updates and Serialization]] · [[SQLAlchemy Transactions and Flush]] · [[FastAPI Local Lab]] · [[_FastAPI]]

[^1]: [[src 2026-12-16 fastapi and pydantic]] · [[src 2026-12-16 sqlalchemy and alembic]] · [[src 2026-12-16 python libraries]] — response models, status codes and returning a response directly.

> [!lesson-nav] FastAPI · 14 of 25
> [[FastAPI Tenant Isolation|← Previous]] · [[_FastAPI|Topic map]] · [[FastAPI Cursor Pagination|Next → Cursor Pagination]]
