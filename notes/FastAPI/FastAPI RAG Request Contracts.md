---
type: howto
status: draft
sources: ["[[src 2026-12-16 langchain and langgraph]]", "[[src 2026-12-16 pgvector and rag services]]", "[[src 2026-12-16 fastapi and pydantic]]", "[[src 2026-12-16 sqlalchemy and alembic]]", "[[src 2026-12-16 python libraries]]"]
created: 2026-12-16
updated: 2026-12-16
verified:
review_after: 2027-06-16
generated_by: "gpt-6.3-astra · medium · Codex (T3 Code)"
levels: [junior, mid, senior]
aliases: []
tags: [enriched, fastapi]
---

# FastAPI RAG Request Contracts

> [!abstract] Expose two operations. A team uploads a short policy once. A colleague can ask about it later and optionally request a live observation.[^1]

## The pattern

FastAPI turns declared Pydantic models into HTTP input contracts and an OpenAPI schema. Keep credentials in the authorization header. The JSON body contains only the user-controlled task. Reject extra fields so attempts to choose a tenant are visible.[^1]

## Follow one request

From `app/contracts.py` in the local lab[^1]

```python
class Strict(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)


class Upload(Strict):
    title: str = Field(min_length=1, max_length=120)
    text: str = Field(min_length=1, max_length=12000)


class Ask(Strict):
    question: str = Field(min_length=1, max_length=600)
    include_status: bool = False

```

POST /documents accepts title and text. POST /ask accepts question and include_status. The server resolves a bearer token to a tenant. The Strict base trims text and forbids unknown fields. It does not enable Pydantic strict type conversion. Read the complete response shape below.

## Try it #level/mid

Use /docs to try a blank question, a request with an extra tenant and one without a token. Expect 422 for the first two with valid credentials and 401 for the last. Compare those failures with a well-formed request that has no evidence.

## Design decision #level/senior

> [!ai] In this application
> The lab has a single permission per fixture token. Real document writers need separate authorization from readers. Authenticate before selecting a tenant, enforce permissions for every tool, restrict input size before buffering large bodies and avoid logging tokens or raw passages.

## Complete implementation

> [!example]- `app/contracts.py` · complete file
> ```python
> from typing import Annotated, Literal
>
> from pydantic import BaseModel, ConfigDict, Field, SecretStr, StringConstraints
> from pydantic_settings import BaseSettings, SettingsConfigDict
>
>
> class Settings(BaseSettings):
>     model_config = SettingsConfigDict(env_prefix="RAG_")
>     db: SecretStr
>     redis: SecretStr
>     tokens: dict[str, str] = Field(repr=False, min_length=1)
>     status_url: str = "http://127.0.0.1:8011"
>     chat_model: str | None = None
>     embedding_model: str | None = None
>
>
> class Strict(BaseModel):
>     model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)
>
>
> class Upload(Strict):
>     title: str = Field(min_length=1, max_length=120)
>     text: str = Field(min_length=1, max_length=12000)
>
>
> class Ask(Strict):
>     question: str = Field(min_length=1, max_length=600)
>     include_status: bool = False
>
>
> class Status(Strict):
>     state: Literal["healthy", "degraded", "down"]
>     checked_at: str = Field(min_length=1, max_length=60)
>
>
> class Evidence(Strict):
>     ref: str
>     title: str
>     text: str
>
>
> class Claim(Strict):
>     ref: str
>     quote: Annotated[str, StringConstraints(min_length=1, max_length=600)]
>
>
> class Selection(Strict):
>     claims: list[Claim] = Field(max_length=4)
>
>
> class Answer(Strict):
>     answer: str
>     outcome: Literal["answered", "insufficient", "partial"]
>     citations: list[Evidence]
>     warnings: list[str]
> ```

> [!ai] Tested example · 2026-12-16
> The Runbook Assistant uses Python 3.15.3, LangChain 1.7.0 and LangGraph 1.3.3. Local tests used scripted chat and lexical vectors. Hosted model behavior and the suggested design exercises remain unverified.

## Check yourself

> [!question]- Who chooses the organization?
> The server resolves the token. The request body cannot supply tenant.

> [!question]- Why distinguish insufficient from 422?
> A valid question can receive no supporting evidence.

## Related

[[Pydantic Models and Constraints]] · [[FastAPI Authentication and Roles]] · [[FastAPI RAG Local Lab]] · [[_FastAPI]]

[^1]: [[src 2026-12-16 langchain and langgraph]] · [[src 2026-12-16 pgvector and rag services]] · [[src 2026-12-16 fastapi and pydantic]] · [[src 2026-12-16 sqlalchemy and alembic]] · [[src 2026-12-16 python libraries]] — FastAPI request bodies, bearer credentials and Pydantic settings.

> [!lesson-nav] FastAPI · 3 of 25
> [[FastAPI RAG Local Lab|← Previous]] · [[_FastAPI|Topic map]] · [[FastAPI RAG Ingestion and Migrations|Next → RAG Ingestion and Migrations]]
