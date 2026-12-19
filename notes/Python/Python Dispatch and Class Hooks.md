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

# Python Dispatch and Class Hooks

> [!abstract] Two feed formats need different parsing. Pick an extension point based on whether the caller knows the value type or a registered source name.[^1]

## The pattern

singledispatch chooses an implementation by the first argument’s runtime type. A class hook runs when a subclass is defined. A registry maps explicit source names to those classes.[^1]

## Run it

Save `dispatch_and_class_hooks.py` beside `pyproject.toml`. Predict the output, then run `uv run python dispatch_and_class_hooks.py`.

```python
from functools import singledispatch
@singledispatch
def title(value: object) -> str:
    raise TypeError(type(value).__name__)
@title.register
def _(value: str) -> str:
    return value.strip()
@title.register
def _(value: bytes) -> str:
    return title(value.decode())  # use the same whitespace rule
print(title(b" API "))
```

The bytes implementation decodes and dispatches again on text. Unsupported values reach the fallback. Two lists with different element annotations share one runtime list class.[^1]

## Change one thing #level/mid

For named feeds try the registry below in the same file. A duplicate key fails when the second class is defined.

```python
feeds: dict[str, type] = {}
class Feed:
    def __init_subclass__(cls, *, key: str, **kw: object) -> None:
        super().__init_subclass__(**kw)
        if key in feeds:
            raise ValueError(key)
        feeds[key] = cls
class Local(Feed, key="local"):
    pass
print(feeds["local"].__name__)
```

## Where it breaks #level/senior

Both registries depend on executing definitions. A plugin module that is never imported registers nothing. Prefer a visible mapping for a small fixed set. Use a hook when independently defined subclasses must follow one registration rule.[^1]

> [!ai] Verified · 2026-12-16
> Ran the example on CPython 3.15.3. The Job Board exercise is original.

## Check yourself

> [!question]- What selects the bytes handler?
> The runtime class of the first argument.

> [!question]- Why invoke super in the hook?
> Other classes in the resolution order may have their own initialization rules.

## Related

[[Python Classes and Dunder Methods]] · [[Python Functions Closures and Decorators]] · [[_Python]]

[^1]: [[src 2026-12-16 python and uv]] — functools.singledispatch, data model customizing class creation.

> [!lesson-nav] Python · 33 of 54
> [[Python Enums and Exhaustive Matching|← Previous]] · [[_Python|Topic map]] · [[Python Paths and Atomic Files|Next → Paths and Atomic Files]]
