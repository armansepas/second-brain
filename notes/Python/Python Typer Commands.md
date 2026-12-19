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

# Python Typer Commands

> [!abstract] The operator wants a preview command that accepts a limit. Put parsing at the edge and keep the calculation callable from tests.[^1]

## The pattern

Typer derives CLI arguments and options from function signatures. A required positional value identifies the feed. A named option with a default adjusts behavior.[^1]

## Run it

First run `uv add typer` in the project. Save `typer_commands.py` beside `pyproject.toml`. Predict the output, then run `uv run python typer_commands.py`.

```python
import typer
from typer.testing import CliRunner
app = typer.Typer()
@app.command()
def preview(feed: str, limit: int = 2) -> None:
    if limit < 1:
        raise typer.BadParameter("limit must be positive")
    typer.echo(f"{feed}: {limit}")
runner = CliRunner()
for value in ("3", "zero", "0"):
    result = runner.invoke(app, ["local", "--limit", value])
    print(result.exit_code, result.stdout.strip())
```

The first invocation prints local: 3 and exits successfully. The parser rejects zero written as a word. The explicit domain check rejects numeric 0.[^1]

## Change one thing #level/mid

Replace everything from runner = onward with a main guard calling app(). Try `uv run python typer_commands.py local --limit 3`. With one command Typer uses the function directly.

## Where it breaks #level/senior

Adding another command can introduce a subcommand layer. Treat the old invocation and exit code as a public interface. Pin them in CliRunner tests before expanding the tool.[^1]

> [!ai] Verified · 2026-12-16
> Ran the example on CPython 3.15.3 with typer 0.29.3. The Job Board exercise is original.

## Check yourself

> [!question]- Where should the positive-limit rule live if the API also uses it?
> Move it into shared validation and translate errors for each caller.

> [!question]- Why test zero and the word zero?
> They fail at different layers, numeric parsing and domain validation.

## Related

[[Python Rich Terminal Reports]] · [[Python Standard Library Highlights]] · [[_Python]]

[^1]: [[src 2026-12-16 python and uv]] · [[src 2026-12-16 python libraries]] — Typer first steps, options, testing and parameter validation.

> [!lesson-nav] Python · 49 of 54
> [[Python Beautiful Soup Selectors|← Previous]] · [[_Python|Topic map]] · [[Python Rich Terminal Reports|Next → Rich Terminal Reports]]
