---
type: howto
status: draft
sources: ["[[src 2026-12-16 python and uv]]"]
created: 2026-12-16
updated: 2026-12-16
verified:
review_after: 2027-06-16
generated_by: "gpt-6.3-astra · medium · Codex (T3 Code)"
levels: [junior]
aliases: []
tags: [enriched, python]
---

# Python Tracebacks and Debugging

> [!abstract] One malformed vacancy stops the import. Use the exception and the call path to find the first incorrect assumption.[^1]

## The pattern

A function gives a calculation a name. `def` introduces the name and parameters. Calling it supplies arguments. `return` sends a result to the caller. A traceback shows the active calls when an exception escaped.[^1]

```mermaid
flowchart LR
  A["report receives raw"] --> B["openings strips text"] --> C["int converts"] --> D["report formats"]
```
*report receives raw → openings strips text → int converts → report formats.*[^1]

## Run it

Save `tracebacks_and_debugging.py` beside `pyproject.toml`. Predict the output, then run `uv run python tracebacks_and_debugging.py`.

```python
def openings(text: str) -> int:
    return int(text.strip())  # conversion can fail

def report(raw: str) -> str:
    return f"{openings(raw)} places"

print(report(" 3 "))
```

The function calls nest. `report` waits for `openings` to produce 3, builds text, then the outer print displays `3 places`. The annotations describe expected values.[^1]

## Change one thing

Replace the argument with `"many"`. Read the last line first (`ValueError`), then the innermost frame (`int` conversion) and the caller that supplied the text. Insert `breakpoint()` before the conversion. At the debugger prompt try `p repr(text)`, `where`, `up`, `p raw`, then `continue`.

## Where it breaks

A conversion error is different from a missing field. Catch `ValueError` around conversion only, attach the row number and keep the original input for diagnosis. Do not convert every failure into zero. That silently closes jobs.[^1]

> [!ai] Verified · 2026-12-16
> Ran the example on CPython 3.15.3. The Job Board exercise is original.

## Check yourself

> [!question]- Which call finishes first?
> openings finishes before report can produce the final string.

> [!question]- Why inspect repr?
> It exposes quotes and escaped whitespace that normal printing can hide.

## Related

[[Python Loops and Lists]] · [[Python Exceptions and Context Managers]] · [[Python Functions Closures and Decorators]] · [[_Python]]

[^1]: [[src 2026-12-16 python and uv]] — tutorial errors and control flow, library pdb and built-in breakpoint.

> [!lesson-nav] Python · 9 of 54
> [[Python Functions from Scratch|← Previous]] · [[_Python|Topic map]] · [[Python First Importable Module|Next → First Importable Module]]
