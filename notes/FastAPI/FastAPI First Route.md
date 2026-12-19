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

# FastAPI First Route

> [!abstract] Start with an API you can run without a database. Given a job ID and an optional preview flag, return a JSON object.[^1]

## The pattern

FastAPI() creates an ASGI application. A decorator registers a function for an HTTP method and path. Uvicorn accepts connections and calls the application. The test client can invoke it in process.[^1]

```mermaid
flowchart LR
  A["Client"] --> B["Uvicorn"] --> C["FastAPI validation"] --> D["Handler"] --> E["JSON"]
```
*The direct test skips the network server.*[^1]

## In the Job Board

In `first.py`

```python
from fastapi import FastAPI
from fastapi.testclient import TestClient

app = FastAPI()


@app.get("/jobs/{job_id}")
async def read_job(job_id: int, preview: bool = False) -> dict[str, int | bool]:
    return {"id": job_id, "preview": preview}


if __name__ == "__main__":
    with TestClient(app) as client:
        print(client.get("/jobs/7?preview=true").json())
        print(client.get("/jobs/bad").status_code)
```

Save first.py in the project from [[FastAPI Local Lab]]. Run `uv run python first.py`. Expect a dictionary with ID 7 and preview True, then 422. Run `uv run uvicorn first:app --reload` and open http://127.0.0.1:8000/docs to try it interactively. Stop with Ctrl+C.[^1]

## Try a change #level/mid

Change the path to /jobs/12 and omit preview. The handler sees False. Try an invalid ID. The error points at the path parameter before the function is called.

## Design review #level/senior

> [!ai] Application decision
> This demonstration echoes input. A typed path establishes the shape of an identifier. Only an authorized query can establish whether the job exists for that caller.

> [!ai] Verified · 2026-12-16
> The linked [[FastAPI Local Lab]] ran on Python 3.15.3, FastAPI 0.168.1, Pydantic 2.14.4 and SQLAlchemy 2.1.10. The changes proposed above are exercises.

## Check yourself

> [!question]- What does first:app mean?
> Import the first module and serve its app object.

> [!question]- Why is the test guarded by __main__?
> Importing the module for Uvicorn should register routes without running the demonstration.

## Related

[[FastAPI Request Parameters]] · [[Python Modules Packages and Imports]] · [[FastAPI Local Lab]] · [[_FastAPI]]

[^1]: [[src 2026-12-16 fastapi and pydantic]] · [[src 2026-12-16 sqlalchemy and alembic]] · [[src 2026-12-16 python libraries]] — FastAPI first steps, path parameters, testing and Uvicorn settings.

> [!lesson-nav] FastAPI · 1 of 25
> [[_FastAPI|← Previous]] · [[_FastAPI|Topic map]] · [[FastAPI RAG Local Lab|Next → RAG Local Lab]]
