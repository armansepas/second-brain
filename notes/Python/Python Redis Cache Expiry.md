---
type: howto
status: draft
sources: ["[[src 2026-12-16 python and uv]]", "[[src 2026-12-16 python libraries]]"]
created: 2026-12-16
updated: 2026-12-16
verified:
review_after: 2027-06-16
generated_by: "gpt-6.3-astra · medium · Codex (T3 Code)"
levels: [junior, mid, senior]
aliases: []
tags: [enriched, python]
---

# Python Redis Cache Expiry

> [!abstract] A cached job title remains visible after an edit. Give each value a finite lifetime and distinguish a cache miss from an empty value.[^1]

## The pattern

A Redis client sends commands to a separate server. SET with ex writes a value and expiry together. GET returns None for a missing key. This local test replaces the server calls while checking the client arguments.[^1]

## Run it

First run `uv add redis` in the project. Save `redis_cache_expiry.py` beside `pyproject.toml`. Predict the output, then run `uv run python redis_cache_expiry.py`.

```python
from unittest.mock import patch
from redis import Redis
client = Redis(decode_responses=True)
key = "org:4:job:7:v1"  # include the tenant
with patch.object(client, "get", return_value=None), patch.object(client, "set") as put:
    title = client.get(key)
    if title is None:
        title = "API"  # stand-in for a committed database read
        client.set(key, title, ex=60)
    put.assert_called_once_with(key, "API", ex=60)
    print(title)
client.close()
```

The miss reads the authoritative value and schedules a one-minute expiry. This mock proves the call shape. A real Redis test is needed to prove expiry.[^1]

## Change one thing #level/mid

Mock an empty string and replace the assertion with put.assert_not_called(). An explicit None test preserves a valid empty value.

## Where it breaks #level/senior

A reader can load the old row, wait while an edit commits and invalidates, then repopulate stale data. Prefer versioned keys or bypass caching where freshness is mandatory. Check permission before cache access.[^1]

> [!ai] Verified · 2026-12-16
> Ran the example on CPython 3.15.3 with redis 8.2.1. The Job Board exercise is original.

## Check yourself

> [!question]- Why include the organization?
> Two tenants must never share a private cache entry.

> [!question]- Does expiry guarantee read-after-write consistency?
> No. It limits a particular entry’s lifetime and a racing fill can start another lifetime.

## Related

[[_Caching]] · [[Python Async Queues and Backpressure]] · [[_Python]]

[^1]: [[src 2026-12-16 python and uv]] · [[src 2026-12-16 python libraries]] — redis-py connections and Redis SET EX.

> [!lesson-nav] Python · 53 of 54
> [[Python pandas Join Checks|← Previous]] · [[_Python|Topic map]] · [[Python What Is New|Next → What Is New]]
