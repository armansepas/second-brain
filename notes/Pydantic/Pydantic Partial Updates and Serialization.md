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

# Pydantic Partial Updates and Serialization

> [!abstract] An editor clears a job description. Preserve the difference between leaving the field untouched and clearing its value.[^1]

## The pattern

A nullable annotation allows None. An explicit default makes omission legal. Pydantic records supplied names in model_fields_set. model_dump returns a mapping and exclude_unset omits values the caller omitted.[^1]

## In the Job Board

In `app/schemas.py`

```python
class EditJob(BaseModel):
    model_config = ConfigDict(extra="forbid")
    description: str | None = Field(default=None, max_length=2000)


class PublicJob(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    title: str
    description: str | None
```

Run contracts.py and compare {} with {'description': None}. Both objects expose None as an attribute. PublicJob requires a description field even though its value may be null. from_attributes lets validation read the selected ORM attributes.[^1]

## Try a change #level/mid

Replace exclude_unset with exclude_none. Both dumps now lose the key. Restore the patch contract and run test_workflow to check that missing preserves x while null clears it.

## Design review #level/senior

> [!ai] Application decision
> Use model_dump(mode="json") for JSON-compatible Python values and model_dump_json for encoded JSON text. Returning encoded text to an encoder can double-encode it. Map ORM rows into explicit public models while required attributes are loaded.

> [!ai] Verified · 2026-12-16
> The linked [[FastAPI Local Lab]] ran on Python 3.15.3, FastAPI 0.168.1, Pydantic 2.14.4 and SQLAlchemy 2.1.10. The changes proposed above are exercises.

## Check yourself

> [!question]- Does a nullable field automatically have a default?
> No. Supply a default if callers may omit it.

> [!question]- Which option preserves explicit null in a patch?
> exclude_unset=True alone keeps explicitly provided values.

## Related

[[FastAPI Patch Semantics]] · [[SQLAlchemy Relationship Loading]] · [[FastAPI Local Lab]] · [[_Pydantic]]

[^1]: [[src 2026-12-16 fastapi and pydantic]] — Pydantic fields, models from attributes and serialization.

> [!lesson-nav] Pydantic · 3 of 5
> [[Pydantic Validators and Strictness|← Previous]] · [[_Pydantic|Topic map]] · [[Pydantic Settings and Environment|Next → Settings and Environment]]
