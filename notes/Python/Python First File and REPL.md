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

# Python First File and REPL

> [!abstract] Try one expression interactively, then make a repeatable job listing in a file. The distinction explains why the same expression can appear to go silent.[^1]

## Two prompts

From `first-board`, enter `uv run python`. The new `>>>` prompt belongs to Python. This is the REPL, a read–evaluate–print loop. Enter these lines without copying the prompt.[^1]

```python
2 + 3              # the REPL displays 5
title = "Backend"  # bind a name to text
title.upper()      # displays 'BACKEND'
title              # still 'Backend'
exit()             # back to your shell
```

A **string** is text delimited by quotes. The dot selects an operation belonging to that value. Parentheses call it. The uppercase result is a new string. Closing the session discards the name.

## Save a program

In your editor create `first-board/listing.py`, beside `pyproject.toml`. Save as plain text. A line starting with `#` is a comment for the reader.[^1]

```python
title = "Backend"
openings = 2
title.upper()  # this result is discarded in a script
print(f"{title}: {openings} openings")
```

Back at the shell enter `uv run python listing.py`. Predict the capitalization. You should see **Backend: 2 openings**. The `f` prefix lets braces insert values. `print` writes the resulting text.

## Make one observable change

Replace the third line with `title = title.upper()`, save and rerun. You should see **BACKEND: 2 openings**. Each run starts again at line one.

> [!warning] Three different failures
> `SyntaxError` under `uv run` usually means you typed a shell command at `>>>`. Exit Python. If Python cannot open the file, run `ls` or `Get-ChildItem` and check the name including its extension. If the old output persists, check that the editor saved the same file you ran.

> [!ai] Verified
> Ran both file variants with CPython 3.15.3.

## Check yourself

> [!question]- What does a bare expression do in a file?
> Python evaluates it. Use the value or print it to see a result.

> [!question]- Why does the next run forget a name created at the prompt?
> Each invocation starts a new interpreter process. Put required setup in the file.

## Related

[[Python Setup with uv]] · [[Python Values and Input]] · [[_Python]]

[^1]: [[src 2026-12-16 python and uv]] — tutorial, interpreter, introduction and input/output.

> [!lesson-nav] Python · 2 of 54
> [[Python Setup with uv|← Previous]] · [[_Python|Topic map]] · [[Python Values and Input|Next → Values and Input]]
