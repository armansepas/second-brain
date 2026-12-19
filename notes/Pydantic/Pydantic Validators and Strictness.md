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

# Pydantic Validators and Strictness

> [!abstract] A syntactically valid band can pay less at the top than at the bottom. Validate both individual values and their relationship.[^1]

## The pattern

Default validation can convert compatible inputs. Strict mode limits conversion. A field constraint such as ge=0 checks one amount. An after model validator sees the typed model after field validation succeeds.[^1]

## In the Job Board

In `contracts.py`

```python
class Band(BaseModel):
    model_config = ConfigDict(strict=True)
    low: int = Field(ge=0)
    high: int = Field(ge=0)

    @model_validator(mode="after")
    def ordered(self) -> Band:
        if self.low > self.high:
            raise ValueError("reversed band")
        return self
```

> [!example]- `contracts.py` · complete file
> ```python
> from pydantic import (
>     BaseModel,
>     ConfigDict,
>     Field,
>     TypeAdapter,
>     ValidationError,
>     model_validator,
> )
>
> from app.schemas import CreateJob, EditJob
>
>
> class Band(BaseModel):
>     model_config = ConfigDict(strict=True)
>     low: int = Field(ge=0)
>     high: int = Field(ge=0)
>
>     @model_validator(mode="after")
>     def ordered(self) -> Band:
>         if self.low > self.high:
>             raise ValueError("reversed band")
>         return self
>
>
> if __name__ == "__main__":
>     for value in (
>         {"low": "1", "high": 2},
>         {"low": 4, "high": 2},
>         {"low": 1, "high": 2},
>     ):
>         try:
>             print(Band.model_validate(value))
>         except ValidationError as err:
>             print(err.errors()[0]["type"])
>     for edit in (EditJob(), EditJob(description=None)):
>         print(edit.model_dump(exclude_unset=True))
>     print(TypeAdapter(list[CreateJob]).validate_json('[{"title":" QA "}]'))
> ```

The first case in contracts.py produces int_type for a numeric string. The second produces value_error for reversed bounds. The third succeeds. Return self on success. Raise ValueError for a failed domain check.[^1]

## Try a change #level/mid

Remove strict mode. The numeric string can now become an integer. Test a Boolean and a negative value too. Compare model_validate with model_validate_json before assuming every type has identical strict Python and JSON rules.

## Design review #level/senior

> [!ai] Application decision
> A before validator sees raw data and must cope with more shapes. Prefer an after validator when typed values suffice. Keep database lookups out of these checks so batch validation does not become a query per item.

> [!ai] Verified · 2026-12-16
> The linked [[FastAPI Local Lab]] ran on Python 3.15.3, FastAPI 0.168.1, Pydantic 2.14.4 and SQLAlchemy 2.1.10. The changes proposed above are exercises.

## Check yourself

> [!question]- Can nonnegative bounds still be invalid?
> Yes. Their order is a separate invariant.

> [!question]- Why does the first example miss the order check?
> The field failed and no fully validated model exists for the after validator.

## Related

[[Pydantic Models and Constraints]] · [[Python Decimal Money]] · [[FastAPI Local Lab]] · [[_Pydantic]]

[^1]: [[src 2026-12-16 fastapi and pydantic]] — Pydantic strict mode, conversion table and validators.

> [!lesson-nav] Pydantic · 2 of 5
> [[Pydantic Models and Constraints|← Previous]] · [[_Pydantic|Topic map]] · [[Pydantic Partial Updates and Serialization|Next → Partial Updates and Serialization]]
