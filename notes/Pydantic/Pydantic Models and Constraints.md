---
type: howto
status: draft
sources: ["[[src 2026-12-16 fastapi and pydantic]]"]
created: 2026-12-16
updated: 2026-12-16
verified:
review_after: 2027-06-16
generated_by: "gpt-6.3-astra · medium · Codex (T3 Code)"
levels: [junior, mid, senior]
aliases: []
tags: [enriched, pydantic]
---

# Pydantic Models and Constraints

> [!abstract] A recruiter submits a title consisting of spaces. Validate the normalized value before it reaches a transaction.[^1]

## The pattern

A BaseModel describes the fields you accept. Annotated attaches constraints to a reusable type. At validation time whitespace is stripped and the length is checked. Forbid unexpected fields to surface misspellings and attempts to set internal fields.[^1]

## In the Job Board

In `app/schemas.py`

```python
Title = Annotated[
    str, StringConstraints(strip_whitespace=True, min_length=1, max_length=100)
]


class CreateJob(BaseModel):
    model_config = ConfigDict(extra="forbid")
    title: Title
    description: str | None = Field(default=None, max_length=2000)
```

> [!example]- `app/schemas.py` · complete file
> ```python
> from typing import Annotated
>
> from pydantic import BaseModel, ConfigDict, Field, StringConstraints
>
> Title = Annotated[
>     str, StringConstraints(strip_whitespace=True, min_length=1, max_length=100)
> ]
>
>
> class CreateJob(BaseModel):
>     model_config = ConfigDict(extra="forbid")
>     title: Title
>     description: str | None = Field(default=None, max_length=2000)
>
>
> class EditJob(BaseModel):
>     model_config = ConfigDict(extra="forbid")
>     description: str | None = Field(default=None, max_length=2000)
>
>
> class PublicJob(BaseModel):
>     model_config = ConfigDict(from_attributes=True)
>     id: int
>     title: str
>     description: str | None
> ```

CreateJob accepts a title and optional description. The organization is absent by design. Run `uv run python contracts.py`. The last example uses TypeAdapter to validate a JSON array of CreateJob values without a wrapper model. The normalized title is QA.[^1]

## Try a change #level/mid

Change QA to spaces. Inspect the error location. The leading index identifies the list item and title identifies the field. Try an extra org field. The model rejects that too.

## Design review #level/senior

> [!ai] Application decision
> A model only checks the rules declared on it. A valid payload can still name a job owned by someone else. Keep authorization in the request path and uniqueness in storage.

> [!ai] Verified · 2026-12-16
> The linked [[FastAPI Local Lab]] ran on Python 3.15.3, FastAPI 0.168.1, Pydantic 2.14.4 and SQLAlchemy 2.1.10. The changes proposed above are exercises.

## Check yourself

> [!question]- Why normalize before checking minimum length?
> Spaces can otherwise satisfy a raw length test.

> [!question]- When is TypeAdapter useful?
> When the target is a type such as a list of models and no enclosing object is needed.

## Related

[[Pydantic Validators and Strictness]] · [[Python Type Hints and Type Checkers]] · [[FastAPI Local Lab]] · [[_Pydantic]]

[^1]: [[src 2026-12-16 fastapi and pydantic]] — Pydantic models, fields, string constraints and type adapters.

> [!lesson-nav] Pydantic · 1 of 5
> [[_Pydantic|← Previous]] · [[_Pydantic|Topic map]] · [[Pydantic Validators and Strictness|Next → Validators and Strictness]]
