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

# FastAPI Errors and OpenAPI

> [!abstract] A client needs to distinguish malformed input, missing credentials, forbidden operations and a duplicate application.[^1]

## The pattern

FastAPI builds a schema from route declarations. HTTPException stops normal processing and supplies a status and detail. Validation produces a structured error with a location. Runtime exceptions and documented response declarations are separate.[^1]

## In the Job Board

In `test_board.py`

```python
def test_boundary() -> None:
    with TestClient(app) as c:
        assert c.get("/live").json() == {"alive": True}
        assert c.get("/jobs").status_code == 401
        assert c.get("/jobs", headers=auth("unknown")).status_code == 401
        assert c.get("/jobs?limit=51", headers=auth("editor")).status_code == 422
        for bad in ({"title": " "}, {"title": "QA", "org": 2}):
            assert c.post("/jobs", headers=auth("editor"), json=bad).status_code == 422
        assert (
            c.post("/jobs", headers=auth("candidate"), json={"title": "QA"}).status_code
            == 403
        )
```

Open /openapi.json and locate the jobs POST. Check its request schema, 201 response and validation errors. The sample also raises 401, 403, 404 and 409 on relevant paths. Custom errors need explicit responses declarations to appear in the contract.[^1]

## Try a change #level/mid

Document 409 on the application decorator with a responses mapping keyed by 409 and a description. Regenerate the schema and compare it with the real conflict body. A declaration alone does not execute a failure path.

## Design review #level/senior

> [!ai] Application decision
> Keep internal exception text out of public messages. Map known domain outcomes deliberately and log unexpected failures under a correlation ID. Test schema shape and runtime behavior separately when generating clients.

> [!ai] Verified · 2026-12-16
> The linked [[FastAPI Local Lab]] ran on Python 3.15.3, FastAPI 0.168.1, Pydantic 2.14.4 and SQLAlchemy 2.1.10. The changes proposed above are exercises.

## Check yourself

> [!question]- Which case produces 422 in the test?
> An out-of-range limit, blank title or unexpected org field fails validation.

> [!question]- Does raising HTTPException automatically document every error?
> No. Declare additional responses on the operation.

## Related

[[FastAPI Integration Tests]] · [[_Web Platform]] · [[FastAPI Local Lab]] · [[_FastAPI]]

[^1]: [[src 2026-12-16 fastapi and pydantic]] · [[src 2026-12-16 sqlalchemy and alembic]] · [[src 2026-12-16 python libraries]] — handling errors, metadata, additional responses and OpenAPI.

> [!lesson-nav] FastAPI · 19 of 25
> [[FastAPI Review Endpoint|← Previous]] · [[_FastAPI|Topic map]] · [[FastAPI Integration Tests|Next → Integration Tests]]
