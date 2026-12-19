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

# Python Slicing and Unpacking

> [!abstract] A preview needs the first two jobs, the remaining jobs and a way to label the featured listing. Use a slice for a range and unpacking for named roles.[^1]

## The pattern

A slice uses start, stop and an optional step. The stop is excluded. Missing bounds extend to the corresponding end for a positive step. Unpacking assigns elements to several names. A starred name collects the remainder as a list.[^1]

## Run it

Save `slicing_and_unpacking.py` beside `pyproject.toml`. Predict the output, then run `uv run python slicing_and_unpacking.py`.

```python
titles = ["API", "QA", "Data", "Web"]
print(titles[:2], titles[2:])  # split at one boundary
print(titles[::2], titles[::-1])
featured, *more = titles
print(featured, more)
print(titles[10:20])
```

The halves contain API and QA, then Data and Web. A step of two selects API and Data. A negative step reverses the traversal. featured receives API. The last slice returns an empty list.[^1]

## Change one thing

Use a one-item list. more becomes empty. Try an empty list next. The slices still work, but unpacking requires a first item and raises ValueError. Check that titles is nonempty before unpacking.

## Where it breaks

A list slice makes a new outer list and shares the objects inside. Replacing a title in the preview leaves the original list intact. Mutating a nested dictionary through the preview can still change the source.[^1]

> [!ai] Verified · 2026-12-16
> Ran the example on CPython 3.15.3. The Job Board exercise is original.

## Check yourself

> [!question]- Why does titles[10] fail when titles[10:20] succeeds?
> A single index needs an existing element. Slice bounds are clipped.

> [!question]- Does reverse slicing edit the original?
> No. It builds a new list.

## Related

[[Python Loops and Lists]] · [[Python Objects Names and Mutability]] · [[_Python]]

[^1]: [[src 2026-12-16 python and uv]] — tutorial introduction, data structures and assignment statements.

> [!lesson-nav] Python · 6 of 54
> [[Python Loops and Lists|← Previous]] · [[_Python|Topic map]] · [[Python Dictionaries and Missing Values|Next → Dictionaries and Missing Values]]
