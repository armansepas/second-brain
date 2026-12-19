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

# Pydantic Settings and Environment

> [!abstract] The same code runs against different databases. Reject missing configuration during startup instead of discovering it halfway through a request.[^1]

## The pattern

BaseSettings resolves field values from configured sources including process environment variables. A prefix groups application variables. Nested data such as the principal mapping is read as JSON.[^1]

## In the Job Board

In `app/config.py`

```python
from typing import Literal

from pydantic import Field, SecretStr
from pydantic_settings import BaseSettings, SettingsConfigDict

type Role = Literal["editor", "candidate"]


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_prefix="BOARD_")
    database_url: SecretStr
    redis_url: SecretStr
    principals: dict[str, tuple[int, int, Role]] = Field(repr=False, min_length=1)
```

BOARD_DATABASE_URL and BOARD_REDIS_URL hold connection URLs. BOARD_PRINCIPALS maps a demo token to organization, person and role. A Literal restricts role spellings. SecretStr masks normal display. get_secret_value retrieves the actual string for the driver.[^1]

## Try a change #level/mid

Temporarily use a role called owner in the local fixture. Start the app and inspect the validation location. Restore editor and restart. A lifespan dependency reads settings when it starts.

## Design review #level/senior

> [!ai] Application decision
> repr=False hides the mapping from the normal representation. It can still appear in a dump or validation error. Avoid logging the settings object or raw failures. Use a real identity provider in deployment. The token map exists solely to exercise policy locally.

> [!ai] Verified · 2026-12-16
> The linked [[FastAPI Local Lab]] ran on Python 3.15.3, FastAPI 0.168.1, Pydantic 2.14.4 and SQLAlchemy 2.1.10. The changes proposed above are exercises.

## Check yourself

> [!question]- Does masking encrypt a credential?
> No. The application can retrieve the underlying value.

> [!question]- Why restart after changing variables?
> The sample shares a settings instance created at application startup.

## Related

[[FastAPI Lifespan and Dependencies]] · [[FastAPI Local Lab]] · [[_Pydantic]]

[^1]: [[src 2026-12-16 fastapi and pydantic]] — Pydantic Settings environment parsing, secret types and field representation.

> [!lesson-nav] Pydantic · 4 of 5
> [[Pydantic Partial Updates and Serialization|← Previous]] · [[_Pydantic|Topic map]] · [[Pydantic What Is New|Next → What Is New]]
