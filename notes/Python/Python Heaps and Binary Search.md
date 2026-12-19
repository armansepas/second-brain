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

# Python Heaps and Binary Search

> [!abstract] A report needs the best two scores and the count at or above a threshold. Those questions benefit from different arrangements of data.[^1]

## The pattern

A heap exposes an extreme at its root without sorting every element. Binary search repeatedly eliminates half a sorted interval. bisect_left returns the insertion index before equal values, bisect_right after them.[^1]

## Run it

Save `heaps_and_binary_search.py` beside `pyproject.toml`. Predict the output, then run `uv run python heaps_and_binary_search.py`.

```python
from bisect import bisect_left, bisect_right
from heapq import nlargest
scores = [7, 9, 7, 3]
print(nlargest(2, scores))
ordered = sorted(scores)  # reuse for many thresholds
lo = bisect_left(ordered, 7)
hi = bisect_right(ordered, 7)
print(lo, hi, hi - lo, len(ordered) - lo)
```

The top two are 9 and 7. The two sevens occupy indices 1 and 2. The half-open interval [1, 3) contains two ties and three scores meet the threshold.[^1]

## Change one thing #level/mid

Set the threshold to 8. Both insertion points are 3. Check equality and bounds before treating an insertion position as an actual match.

## Where it breaks #level/senior

For a small top k on a stream keep a min-heap of k winners. Replace its root only when a better item arrives. Each replacement costs logarithmic work in k. For repeated lookups use sorted data. An insertion into a list still shifts a linear suffix.[^1]

> [!ai] Verified · 2026-12-16
> Ran the example on CPython 3.15.3. The Job Board exercise is original.

## Check yourself

> [!question]- Why does an absent value have an index?
> The result describes where it could be inserted while maintaining order.

> [!question]- Can you display the heap list directly as a ranking?
> Only the root has the extreme guarantee. Sort the retained winners for presentation.

## Related

[[Python Sorting and Ranking]] · [[Python Iterators and Generators]] · [[_Python]]

[^1]: [[src 2026-12-16 python and uv]] — heapq and bisect performance notes.

> [!lesson-nav] Python · 30 of 54
> [[Python Sorting and Ranking|← Previous]] · [[_Python|Topic map]] · [[Python Queues and Dependency Graphs|Next → Queues and Dependency Graphs]]
