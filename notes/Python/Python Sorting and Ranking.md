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

# Python Sorting and Ranking

> [!abstract] A search result keeps changing order on ties. Decide which field breaks a tie before sorting.[^1]

## The pattern

A key function projects each row into a comparison value. Tuples compare left to right. A stable sort retains input order among equal keys. sorted builds a new list and list.sort modifies its receiver.[^1]

## Run it

Save `sorting_and_ranking.py` beside `pyproject.toml`. Predict the output, then run `uv run python sorting_and_ranking.py`.

```python
from operator import itemgetter
jobs = [(8, 90), (2, 90), (3, 95)]
print(sorted(jobs, key=itemgetter(1), reverse=True))
ranked = sorted(jobs, key=lambda j: (-j[1], j[0]))
print(ranked, jobs[0])  # original order survives
```

The first order is 3, 8, 2. The second is 3, 2, 8. Negating only the score makes the primary key descend while the identifier ascends.[^1]

## Change one thing #level/mid

Reverse the input. The score-only result changes. The tuple key still yields 3, 2, 8. Assert that property with two differently shuffled inputs.

## Where it breaks #level/senior

Stable sorting preserves whatever tie order arrived. A query with unspecified order can change between reads. Use the same total ordering in storage, the cursor and the display. Even then a changing score can move between pages.[^1]

> [!ai] Verified · 2026-12-16
> Ran the example on CPython 3.15.3. The Job Board exercise is original.

## Check yourself

> [!question]- How often is the key computed?
> Once per element during a sort. Compute expensive normalization there.

> [!question]- Why avoid reverse on the whole tuple?
> It would also invert the ascending ID tie breaker.

## Related

[[Python Heaps and Binary Search]] · [[Python Built-in Types and Comprehensions]] · [[_Python]]

[^1]: [[src 2026-12-16 python and uv]] — sorting HOWTO, operator.itemgetter.

> [!lesson-nav] Python · 29 of 54
> [[Python 3.14 and 3.15 Changes|← Previous]] · [[_Python|Topic map]] · [[Python Heaps and Binary Search|Next → Heaps and Binary Search]]
