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

# Python Rich Terminal Reports

> [!abstract] An operator wants readable import totals while automation still needs clean JSON. Give human output a separate destination.[^1]

## The pattern

A Console writes rendered objects to a stream. A Table has columns and rows. Use Text to render untrusted labels literally so brackets are never interpreted as markup.[^1]

## Run it

First run `uv add rich` in the project. Save `rich_terminal_reports.py` beside `pyproject.toml`. Predict the output, then run `uv run python rich_terminal_reports.py`.

```python
from io import StringIO
from rich.console import Console
from rich.table import Table
from rich.text import Text
stream = StringIO()  # capture without terminal dependencies
console = Console(file=stream, width=40, color_system=None)
table = Table("Feed", "Accepted")
table.add_row(Text("[QA]"), "12")
console.print(table)
print(stream.getvalue())
```

The result shows a two-column table containing the literal label [QA]. Redirect the console to stderr in the real command with Console(stderr=True).[^1]

## Change one thing #level/mid

Change width to 20 and use a long title. Observe wrapping. Check that values survive without pinning the entire border drawing in a fragile snapshot.

## Where it breaks #level/senior

Terminal layout depends on width, color and Unicode support. Emit versioned JSON for programs and test those fields independently of formatting.[^1]

> [!ai] Verified · 2026-12-16
> Ran the example on CPython 3.15.3 with rich 15.0.0. The Job Board exercise is original.

## Check yourself

> [!question]- Why use StringIO?
> It records rendered output in memory for assertions.

> [!question]- Which stream should carry piped data?
> Reserve stdout for machine-readable records.

## Related

[[Python Typer Commands]] · [[Python Logging and Diagnostics]] · [[_Python]]

[^1]: [[src 2026-12-16 python and uv]] · [[src 2026-12-16 python libraries]] — Rich tables, console capture and text.

> [!lesson-nav] Python · 50 of 54
> [[Python Typer Commands|← Previous]] · [[_Python|Topic map]] · [[Python NumPy Arrays and Broadcasting|Next → NumPy Arrays and Broadcasting]]
