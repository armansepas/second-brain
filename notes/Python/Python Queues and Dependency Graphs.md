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

# Python Queues and Dependency Graphs

> [!abstract] A report needs cleaned jobs and exchange rates. Schedule prerequisites first and keep a separate queue of work ready to run.[^1]

## The pattern

Represent a graph as a mapping from each task to the tasks it needs. A topological ordering places every prerequisite before its dependent. A deque supports efficient insertion and removal at either end.[^1]

## Run it

Save `queues_and_dependency_graphs.py` beside `pyproject.toml`. Predict the output, then run `uv run python queues_and_dependency_graphs.py`.

```python
from collections import deque
from graphlib import TopologicalSorter
needs = {"report": {"clean", "rates"}, "clean": {"fetch"}}
plan = TopologicalSorter(needs)
plan.prepare()  # detects cycles before we start
while plan.is_active():
    ready = deque(sorted(plan.get_ready()))
    while ready:
        task = ready.popleft()
        print(task)
        plan.done(task)
```

Fetch and rates are ready together. Clean waits for fetch. Report waits for both branches. Sorting each ready batch gives repeatable output for this demonstration.[^1]

## Change one thing #level/mid

Add `needs["fetch"] = {"report"}` before constructing the plan. prepare raises CycleError. Trace report → clean → fetch → report and remove the incorrect prerequisite.

## Where it breaks #level/senior

A worker queue may report completion later than submission. Call done only after success or downstream tasks can read partial data. Define a failure policy so a failed prerequisite cannot leave a scheduler waiting forever.[^1]

> [!ai] Verified · 2026-12-16
> Ran the example on CPython 3.15.3. The Job Board exercise is original.

## Check yourself

> [!question]- Why does rates run without its own mapping entry?
> A predecessor mentioned alone is added without prerequisites.

> [!question]- Does get_ready execute the tasks?
> It returns eligible nodes. A caller schedules work and acknowledges completion.

## Related

[[Python Iterators and Generators]] · [[Python Async with asyncio]] · [[_Python]]

[^1]: [[src 2026-12-16 python and uv]] — graphlib.TopologicalSorter and collections.deque.

> [!lesson-nav] Python · 31 of 54
> [[Python Heaps and Binary Search|← Previous]] · [[_Python|Topic map]] · [[Python Enums and Exhaustive Matching|Next → Enums and Exhaustive Matching]]
