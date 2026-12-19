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

# FastAPI Authentication and Roles

> [!abstract] An editor can post a job. A candidate can apply. Establish who called before allowing either operation.[^1]

## The pattern

HTTPBearer extracts a bearer credential. The lab resolves it against a local fixture that returns organization, person and role. Authentication establishes identity. A role check decides whether that identity can perform an operation.[^1]

## In the Job Board

In `app/dependencies.py`

```python
async def identify(
    config: Config,
    token: Annotated[HTTPAuthorizationCredentials, Depends(HTTPBearer())],
) -> Actor:
    # Local fixtures only. Replace with a verified identity provider for deployment.
    actor = config.principals.get(token.credentials)
    if actor is None:
        raise HTTPException(
            401, "Unknown token", headers={"WWW-Authenticate": "Bearer"}
        )
    return actor

```

Use Authorize in /docs and enter the local token editor. Repeat with candidate and other. Missing or unknown credentials produce 401. A candidate creating a job receives 403. See the require function in [[FastAPI Lifespan and Dependencies]].[^1]

## Try a change #level/mid

Run test_boundary. Then send the same valid body with each token. Keep the body identical so the status difference isolates the policy. Never reuse these predictable tokens outside this disposable lab.

## Design review #level/senior

> [!ai] Application decision
> Production needs a trusted identity system with credential validation, expiry and revocation rules. For signed tokens verify the intended issuer and audience as well as the signature. Map current membership server-side. See [[_Auth Concepts]]. Never deploy this fixture map as authentication.

> [!ai] Verified · 2026-12-16
> The linked [[FastAPI Local Lab]] ran on Python 3.15.3, FastAPI 0.168.1, Pydantic 2.14.4 and SQLAlchemy 2.1.10. The changes proposed above are exercises.

## Check yourself

> [!question]- Does HTTPBearer verify who owns a token?
> It parses the credential. The identity provider must verify it.

> [!question]- What does a role failure look like here?
> An authenticated caller with the wrong role receives 403.

## Related

[[_Auth Concepts]] · [[FastAPI Tenant Isolation]] · [[FastAPI Local Lab]] · [[_FastAPI]]

[^1]: [[src 2026-12-16 fastapi and pydantic]] · [[src 2026-12-16 sqlalchemy and alembic]] · [[src 2026-12-16 python libraries]] — security first steps, HTTPBearer reference and application tests.

> [!lesson-nav] FastAPI · 12 of 25
> [[FastAPI Lifespan and Dependencies|← Previous]] · [[_FastAPI|Topic map]] · [[FastAPI Tenant Isolation|Next → Tenant Isolation]]
