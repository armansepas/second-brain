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

# Python NumPy Arrays and Broadcasting

> [!abstract] Two offices report weekly job counts. Subtract a different target for each column and catch the silent wrong-axis case.[^1]

## The pattern

An ndarray has a shape and element dtype. Broadcasting compares dimensions from the right. Equal sizes or a size of one are compatible. An axis is a numbered dimension.[^1]

## Run it

First run `uv add numpy` in the project. Save `numpy_arrays_and_broadcasting.py` beside `pyproject.toml`. Predict the output, then run `uv run python numpy_arrays_and_broadcasting.py`.

```python
import numpy as np
counts = np.array([[3, 7], [4, 9]])
targets = np.array([2, 5])
print(counts - targets)             # per column
print(counts - targets[:, None])    # per row
print(counts.sum(axis=0))
view = counts[:, 0]
view[0] = 99
print(counts[0, 0])
```

Column differences are [1, 2] and [2, 4]. Row differences are [1, 5] and [-1, 4]. Column totals are 7 and 16. Basic slicing shares storage, so the last print is 99.[^1]

## Change one thing #level/mid

Repeat with three rows and two columns. The mistaken orientation now fails instead of silently giving plausible values. Use copy() when editing a preview must leave the input unchanged.

## Where it breaks #level/senior

Broadcasting can avoid copying the smaller operand while still allocating a large result. Estimate shape times item size and process chunks if a pairwise matrix exceeds the budget.[^1]

> [!ai] Verified · 2026-12-16
> Ran the example on CPython 3.15.3 with numpy 2.5.5. The Job Board exercise is original.

## Check yourself

> [!question]- Why did both orientations work initially?
> Both dimensions were two, concealing an axis mistake.

> [!question]- What does axis=0 remove?
> The row dimension is reduced and one total remains per column.

## Related

[[Python pandas Join Checks]] · [[_pandas]] · [[_Python]]

[^1]: [[src 2026-12-16 python and uv]] · [[src 2026-12-16 python libraries]] — NumPy broadcasting, indexing, copies and views.

> [!lesson-nav] Python · 51 of 54
> [[Python Rich Terminal Reports|← Previous]] · [[_Python|Topic map]] · [[Python pandas Join Checks|Next → pandas Join Checks]]
