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

# Python Async Queues and Backpressure

> [!abstract] A fast parser overwhelms a slow writer. Bound the number of waiting jobs and make completion observable.[^1]

## The pattern

A bounded asyncio queue suspends put when full. A consumer awaits get, processes the item and acknowledges each retrieval. join waits for the outstanding count to reach zero.[^1]

## Run it

Save `async_queues_and_backpressure.py` beside `pyproject.toml`. Predict the output, then run `uv run python async_queues_and_backpressure.py`.

```python
import asyncio
async def main() -> None:
    q = asyncio.Queue[str | None](maxsize=2)
    async def worker() -> None:
        while True:
            item = await q.get()
            try:
                if item is None: return
                print(item)
            finally:
                q.task_done()  # also count the stop marker
    async with asyncio.TaskGroup() as group:
        group.create_task(worker())
        for job in ("API", "QA", None): await q.put(job)
        await q.join()
asyncio.run(main())
```

The worker prints API and QA. The stop marker terminates it. Acknowledging every retrieved item permits join to complete.[^1]

## Change one thing #level/mid

Start a second consumer. Send two stop markers after all jobs. With only one, join can finish while the other worker still waits and the TaskGroup cannot exit.

## Where it breaks #level/senior

The queue bounds waiting items, plus each worker can hold an item. task_done is accounting and does not certify persistence. Let worker errors fail the group and persist critical jobs outside process memory.[^1]

> [!ai] Verified · 2026-12-16
> Ran the example on CPython 3.15.3. The Job Board exercise is original.

## Check yourself

> [!question]- What happens if task_done is omitted once?
> join waits indefinitely unless cancelled.

> [!question]- Why await put instead of spawning a task for every put?
> Awaiting slows the producer. Pending put tasks could accumulate unboundedly.

## Related

[[Python Async with asyncio]] · [[Python Threads Processes and Interpreters]] · [[_Python]]

[^1]: [[src 2026-12-16 python and uv]] — asyncio queues, tasks and cancellation.

> [!lesson-nav] Python · 40 of 54
> [[Python Threads Processes and Interpreters|← Previous]] · [[_Python|Topic map]] · [[Python Logging and Diagnostics|Next → Logging and Diagnostics]]
