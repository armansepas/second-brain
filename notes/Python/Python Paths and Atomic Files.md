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

# Python Paths and Atomic Files

> [!abstract] A nightly export fails halfway. Readers should see either yesterday’s complete report or today’s complete report.[^1]

## The pattern

Use Path to join components and choose an explicit encoding. Stage a complete file in the same directory and replace the destination after closing the writer.[^1]

## Run it

Save `paths_and_atomic_files.py` beside `pyproject.toml`. Predict the output, then run `uv run python paths_and_atomic_files.py`.

```python
from pathlib import Path
from tempfile import TemporaryDirectory
with TemporaryDirectory() as folder:
    dest = Path(folder) / "jobs.txt"
    dest.write_text("old", encoding="utf-8")
    stage = dest.with_suffix(".tmp")  # one writer in this lab
    stage.write_text("Café", encoding="utf-8")
    print(dest.read_text(encoding="utf-8"))
    stage.replace(dest)
    print(dest.read_text(encoding="utf-8"))
```

The destination reads old and then Café. The temporary directory and its children disappear on exit. Relative paths start at the process working directory.[^1]

## Change one thing #level/mid

Raise an exception before replace. Inspect the destination before the enclosing context exits. It still holds old. In a real directory clean up abandoned staging files.

## Where it breaks #level/senior

Successful same-filesystem rename on POSIX gives atomic visibility. Crash durability requires a separate persistence policy. Concurrent writers also need unique staging names and coordination or the last replacement wins.[^1]

> [!ai] Verified · 2026-12-16
> Ran the example on CPython 3.15.3. The Job Board exercise is original.

## Check yourself

> [!question]- Why stage beside the target?
> Cross-filesystem replacement can fail.

> [!question]- What if a path component is absolute?
> It can discard earlier components. Keep untrusted names separate from destination selection.

## Related

[[Python CSV and JSON Lines]] · [[Python Exceptions and Context Managers]] · [[_Python]]

[^1]: [[src 2026-12-16 python and uv]] — pathlib, tempfile and os.replace.

> [!lesson-nav] Python · 34 of 54
> [[Python Dispatch and Class Hooks|← Previous]] · [[_Python|Topic map]] · [[Python CSV and JSON Lines|Next → CSV and JSON Lines]]
