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

# FastAPI Request Parameters

> [!abstract] A list endpoint needs paging controls while a create endpoint requires structured input. Choose where each value travels.[^1]

## The pattern

A name in the path template binds a path parameter. A scalar absent from the path normally becomes a query parameter. A Pydantic model normally supplies a JSON body. Depends declares a value supplied by another callable.[^1]

## In the Job Board

In `app/routes.py`

```python
@router.get("")
async def listing(
    user: User,
    db: DB,
    after: Annotated[int, Query(ge=0)] = 0,
    limit: Annotated[int, Query(ge=1, le=50)] = 20,
) -> list[PublicJob]:
```

Annotated keeps the Python type and adds Query metadata. The defaults are 0 and 20. Send GET /jobs?limit=51 with an editor token and expect 422. Compare with POST /jobs where title comes from JSON.[^1]

## Try a change #level/mid

Try after=-1, limit=0, limit=50 and limit=abc. Inspect the location in each error. A valid request needs credentials even when paging fields are correct.

## Design review #level/senior

> [!ai] Application decision
> A maximum page size bounds the number of returned parents. It cannot bound the size of each row or the cost of a sort. Review payload size and query plans independently.

> [!ai] Verified · 2026-12-16
> The linked [[FastAPI Local Lab]] ran on Python 3.15.3, FastAPI 0.168.1, Pydantic 2.14.4 and SQLAlchemy 2.1.10. The changes proposed above are exercises.

## Check yourself

> [!question]- Why is limit optional?
> Its signature supplies a default.

> [!question]- What does ge=0 express?
> Values below zero fail validation.

## Related

[[FastAPI Cursor Pagination]] · [[Pydantic Models and Constraints]] · [[FastAPI Local Lab]] · [[_FastAPI]]

[^1]: [[src 2026-12-16 fastapi and pydantic]] · [[src 2026-12-16 sqlalchemy and alembic]] · [[src 2026-12-16 python libraries]] — query parameters, numeric validation and request body.

> [!lesson-nav] FastAPI · 9 of 25
> [[FastAPI Local Lab|← Previous]] · [[_FastAPI|Topic map]] · [[FastAPI Routers and Project Layout|Next → Routers and Project Layout]]
