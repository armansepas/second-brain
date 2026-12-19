---
type: howto
status: draft
sources: ["[[src 2026-12-16 python and uv]]"]
created: 2026-12-16
updated: 2026-12-16
verified:
review_after: 2027-06-16
generated_by: "gpt-6.3-astra · medium · Codex (T3 Code)"
levels: [junior, mid, senior]
aliases: []
tags: [enriched, python]
---

# Python Enums and Exhaustive Matching

> [!abstract] A job can be open, paused or closed. Turn external text into a finite set before deciding which action is legal.[^1]

## The pattern

A StrEnum member has a name and a string value. Constructing the enum checks incoming values. A match statement tests patterns in order. Qualified names match specific members.[^1]

## Run it

Save `enums_and_exhaustive_matching.py` beside `pyproject.toml`. Predict the output, then run `uv run python enums_and_exhaustive_matching.py`.

```python
from enum import StrEnum
from typing import assert_never
class State(StrEnum):
    OPEN = "open"
    PAUSED = "paused"
    CLOSED = "closed"

def action(state: State) -> str:
    match state:
        case State.OPEN: return "apply"
        case State.PAUSED | State.CLOSED: return "view"
        case _: assert_never(state)  # checker should see no remaining member
print(action(State("open")))
```

The constructor accepts open and prints apply. Passing uppercase OPEN as a value raises ValueError. Looking up `State["OPEN"]` uses the member name instead.[^1]

## Change one thing #level/mid

Add ARCHIVED with value archived. Run mypy again. The remaining branch now has a possible value. Decide explicitly whether archived entries can be viewed.

## Where it breaks #level/senior

An old consumer receiving a new producer state fails during construction before matching. Choose a versioned contract, reject unknown input clearly or preserve unknown values separately. Never silently grant apply permission.[^1]

> [!ai] Verified · 2026-12-16
> Ran the example on CPython 3.15.3. The Job Board exercise is original.

## Check yourself

> [!question]- Does assert_never validate untrusted text?
> The enum constructor validates text. assert_never marks an unreachable branch and raises if reached.

> [!question]- Why qualify State.OPEN?
> A bare name can capture the subject rather than compare to the constant.

## Related

[[Python Type Hints and Type Checkers]] · [[Python Dataclasses and Protocols]] · [[_Python]]

[^1]: [[src 2026-12-16 python and uv]] — enum.StrEnum, typing.assert_never and reference match.

> [!lesson-nav] Python · 32 of 54
> [[Python Queues and Dependency Graphs|← Previous]] · [[_Python|Topic map]] · [[Python Dispatch and Class Hooks|Next → Dispatch and Class Hooks]]
