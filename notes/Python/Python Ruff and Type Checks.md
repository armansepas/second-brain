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

# Python Ruff and Type Checks

> [!abstract] Catch an unused import, inconsistent formatting and a wrong return type at different stages. Start from [[Python Setup with uv]].[^1]

## Install the checks

Run from first-board. A development dependency supports work on this project. Consumers of the built wheel do not need these tools.[^1]

```sh
uv add --dev ruff mypy pytest
uv run ruff check src
uv run ruff format --check src
uv run mypy src
```

Ruff check finds enabled rule violations. The formatter normalizes layout. mypy compares declared and inferred types. Observe that all three pass on the generated package.

## Break a promise #level/mid

In `src/first_board/__init__.py` add this function temporarily.

```python
def openings(raw: str) -> int:
    return raw  # intentionally wrong
```

Formatting cannot convert the returned text. Run mypy and look for an incompatible return type. Change the return to `int(raw)`. Add a test for invalid text because the checker cannot prove that a string is numeric.

## Continuous integration #level/senior

Use `uv sync --locked` before running checks. Locally run `uv run ruff check --fix src`, inspect the diff, then `uv run ruff format src`. Keep CI in check mode so a missing committed edit fails visibly. Add `--strict` to mypy when the package has annotations throughout.


> [!ai] Verified on Linux
> Ran the main walkthrough in first-board using CPython 3.15.3, uv 0.13.16, Ruff 0.17.7, mypy 2.4.1 and pytest 9.2.0. No package was published.

## Check yourself

> [!question]- Which check changes files here?
> The local fix and format commands. The first block only checks source after installation.

> [!question]- Can a clean type check prove input is valid?
> No. Conversion and validation still run at the boundary.

## Related

[[Python Testing with pytest]] · [[Python Type Hints and Type Checkers]] · [[_Python]]

[^1]: [[src 2026-12-16 python and uv]] · [[src 2026-12-16 python libraries]] — Ruff linter and formatter, mypy getting started, uv dependency groups.

> [!lesson-nav] Python · 42 of 54
> [[Python Logging and Diagnostics|← Previous]] · [[_Python|Topic map]] · [[Python pytest Isolation|Next → pytest Isolation]]
