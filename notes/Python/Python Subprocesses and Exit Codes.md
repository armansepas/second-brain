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

# Python Subprocesses and Exit Codes

> [!abstract] The scraper launches a separate reporting command. Distinguish an unsuccessful command from one that never started.[^1]

## The pattern

Pass a sequence of arguments to run. The first selects the executable. Capture the output streams and choose whether a nonzero exit should raise.[^1]

## Run it

Save `subprocesses_and_exit_codes.py` beside `pyproject.toml`. Predict the output, then run `uv run python subprocesses_and_exit_codes.py`.

```python
import subprocess, sys
args = [sys.executable, "-c", "import sys; print(sys.argv[1])"]
result = subprocess.run([*args, "API jobs"], check=True,
                        text=True, capture_output=True, timeout=5)
print(result.returncode, result.stdout.strip())
```

The result is 0 API jobs. The space stays inside one argument. sys.executable runs the same interpreter as the parent.[^1]

## Change one thing #level/mid

Use `raise SystemExit(4)` as the child program. Inspect CalledProcessError.returncode. A missing executable instead raises an OS error and a deadline raises TimeoutExpired.

## Where it breaks #level/senior

Captured output accumulates in memory. Redirect a large export to a file. Keep shell interpretation off, limit allowed flags and never interpolate external text into the child program.[^1]

> [!ai] Verified · 2026-12-16
> Ran the example on CPython 3.15.3. The Job Board exercise is original.

## Check yourself

> [!question]- Why text=True?
> Decode captured streams into strings.

> [!question]- Does check=True guarantee a valid report?
> It checks the exit code. Validate the output separately.

## Related

[[Python Standard Library Highlights]] · [[Python Paths and Atomic Files]] · [[_Python]]

[^1]: [[src 2026-12-16 python and uv]] — subprocess.run and exceptions.

> [!lesson-nav] Python · 38 of 54
> [[Python SQLite Transactions|← Previous]] · [[_Python|Topic map]] · [[Python Threads Processes and Interpreters|Next → Threads Processes and Interpreters]]
