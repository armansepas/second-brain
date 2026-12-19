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

# Python pytest Isolation

> [!abstract] One test passes alone and fails after another test. Control who owns the mutable input.[^1]

## Make the failure reproducible

After [[Python Ruff and Type Checks]], save `first-board/test_listing.py`. Each argument set creates a test case. pytest supplies a fixture by matching the parameter name.[^1]

```python
import pytest


@pytest.fixture
def seen() -> list[str]:
    return []


@pytest.mark.parametrize("raw", [" QA ", "QA"])
def test_clean(seen: list[str], raw: str) -> None:
    seen.append(raw.strip())
    assert seen == ["QA"]
```

Run `uv run pytest -q test_listing.py`. Both pass. The default fixture lifetime is one test.

## Cause a leak #level/mid

Change the decorator to `@pytest.fixture(scope="module")`. The second assertion now sees two entries. Run `uv run pytest --collect-only -q test_listing.py` and select a single quoted node ID. It passes alone. Restore function scope and rerun both.

## Expensive setup #level/senior

Separate shared infrastructure from mutable state. Reuse the database server, create isolated data per test and register cleanup with a yield fixture. Code after yield runs during teardown. Register each resource before starting the next acquisition so an earlier resource can still be cleaned up if a later setup fails.


> [!ai] Verified on Linux
> Ran the main walkthrough in first-board using CPython 3.15.3, uv 0.13.16, Ruff 0.17.7, mypy 2.4.1 and pytest 9.2.0. No package was published.

## Check yourself

> [!question]- Why does the second case fail?
> Both tests append to the same module-scoped list.

> [!question]- Does parametrization copy every value?
> No. Supply fresh mutable inputs when tests modify them.

## Related

[[Python Testing with pytest]] · [[_Python]]

[^1]: [[src 2026-12-16 python and uv]] · [[src 2026-12-16 python libraries]] — pytest fixture scopes, parametrization and test selection.

> [!lesson-nav] Python · 43 of 54
> [[Python Ruff and Type Checks|← Previous]] · [[_Python|Topic map]] · [[Python Wheels and Publishing|Next → Wheels and Publishing]]
