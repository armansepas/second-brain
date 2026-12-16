---
type: source
status: draft
sources: []
created: 2026-12-16
updated: 2026-12-16
verified:
review_after: 2027-01-16
generated_by: "gpt-6.3-astra · medium · Codex (T3 Code)"
levels: [junior, mid, senior]
aliases: []
tags: [enriched, python]
---

# python and uv

## Origin

Fetched 2026-12-16 into `raw/2026-12-16-python-stack/`. Python Software Foundation and contributors, [CPython v3.15.3](https://github.com/python/cpython/tree/v3.15.3/Doc) (released December 8, [changelog](https://docs.python.org/3.15/whatsnew/changelog.html#python-3-15-3-final)). Astral, [uv 0.13.16](https://github.com/astral-sh/uv/tree/0.13.16/docs) (December 16, [changes](https://github.com/astral-sh/uv/blob/0.13.16/CHANGELOG.md)). Source trees under `cpython/Doc` and `uv/docs`. Compared with [[src 2026-11-30 python docs]].

## Summary

The tutorial starts with the interpreter, values and control flow. The reference specifies evaluation, binding and the object model. Library chapters document concrete APIs and their limits. uv supplies managed Python, a reproducible environment and a build path for the same project.

## Evidence

- [Installation](https://docs.astral.sh/uv/getting-started/installation/) — “The installation script may be inspected before use”.
- [Project layout](https://docs.astral.sh/uv/concepts/projects/layout/) — “To run a command in the project environment, use `uv run`.”
- uv changelog 0.13.15 — “Add CPython 3.14.11 and 3.15.3”. 0.13.16 — “Write the PEP 838 `python-version` field to `pyvenv.cfg`”.
- [Introduction](https://docs.python.org/3.15/tutorial/introduction.html) — “indentation is Python's way of grouping” and “Python strings cannot be changed”.
- [Control flow](https://docs.python.org/3.15/tutorial/controlflow.html) — “The given end point is never part of the generated sequence” and “The default value is evaluated only once.”
- [Errors](https://docs.python.org/3.15/tutorial/errors.html) — “The last line of the error message indicates what happened.”
- [Library](https://docs.python.org/3.15/library/) — heapq, “its smallest element is always the root”. Each lesson names the relevant module or HOWTO in its footnote.

- CPython 3.15.3, gh-162525 — “It now writes their characters, like the pure Python encoder.” gh-159449 — “Fix a free-threaded asyncio race leading to segfaults.”

## Notes

[[_Python]] lists the first programs, language, library and project lessons. [[Python What Is New]] records the upgrade. Examples and failure cases are original exercises.

## Library references

- [Sorting HOWTO](https://docs.python.org/3.15/howto/sorting.html) — “Sorts are guaranteed to be” stable. Examples compare stable ties with a secondary key.
- [functools](https://docs.python.org/3.15/library/functools.html#functools.singledispatch) — “dispatch happens on the type of the first argument”.
- [asyncio queues](https://docs.python.org/3.15/library/asyncio-queue.html) — “``await put()`` blocks when the queue reaches *maxsize*”.
- [CSV](https://docs.python.org/3.15/library/csv.html) — “it should be opened with ``newline=''``”.
- [uv workspaces](https://docs.astral.sh/uv/concepts/projects/workspaces/) — “the workspace shares a single lockfile”.
- [Library index](https://docs.python.org/3.15/library/index.html) · [Language reference](https://docs.python.org/3.15/reference/index.html) · [Tutorial](https://docs.python.org/3.15/tutorial/index.html). The lesson footnotes name the sections in the captured release.
